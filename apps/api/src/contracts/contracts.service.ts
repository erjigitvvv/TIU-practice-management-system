import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ContractStatus, ContractType, NotificationType, Role } from '@prisma/client';
import * as crypto from 'crypto';
import PDFDocument from 'pdfkit';
import * as QRCode from 'qrcode';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class ContractsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
    private readonly configService: ConfigService,
    private readonly notificationsService: NotificationsService,
    private readonly auditService: AuditService,
  ) {}

  async generateForApplication(
    applicationId: string,
    issuedById?: string,
    type: ContractType = ContractType.TRIPARTITE,
  ) {
    const application = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: {
        student: {
          include: { studentProfile: true, faculty: true, department: true },
        },
        company: true,
        practicePeriod: true,
        practiceSlot: true,
        supervisor: true,
        contract: true,
      },
    });

    if (!application) throw new NotFoundException('Application not found');
    if (application.contract) return application.contract;

    const year = new Date().getFullYear();
    const facultyCode = application.student.faculty?.code ?? 'TIU';
    const seq = String((await this.prisma.contract.count()) + 1).padStart(4, '0');
    const contractNumber = `TIU-${year}-${facultyCode}-${seq}`;
    const verificationCode = crypto.randomBytes(6).toString('hex').toUpperCase();

    const appUrl = this.configService.get<string>(
      'NEXT_PUBLIC_APP_URL',
      'http://localhost:3000',
    );
    const verifyUrl = `${appUrl}/verify/${verificationCode}`;
    const qrBuffer = await QRCode.toBuffer(verifyUrl, { width: 140, margin: 1 });

    const pdfBuffer = await this.buildPdfBuffer({
      contractNumber,
      verificationCode,
      verifyUrl,
      qrBuffer,
      studentName: `${application.student.lastName} ${application.student.firstName} ${application.student.middleName ?? ''}`.trim(),
      studentCode: application.student.studentProfile?.studentCode ?? 'N/A',
      groupName: application.student.studentProfile?.groupName ?? 'N/A',
      facultyName: application.student.faculty?.nameUz ?? 'TIU',
      departmentName: application.student.department?.nameUz ?? 'Kafedra',
      companyName: application.company.name,
      companyAddress: application.company.address,
      companyTin: application.company.tin ?? 'N/A',
      periodName: application.practicePeriod.nameUz,
      startDate: application.practicePeriod.startDate.toISOString().slice(0, 10),
      endDate: application.practicePeriod.endDate.toISOString().slice(0, 10),
      supervisorName: application.supervisor
        ? `${application.supervisor.lastName} ${application.supervisor.firstName}`
        : 'Tayinlanmagan',
    });

    const pdfPath = await this.storageService.saveFile(
      'contracts',
      `${contractNumber}.pdf`,
      pdfBuffer,
    );

    const contract = await this.prisma.contract.create({
      data: {
        applicationId,
        contractNumber,
        verificationCode,
        type,
        status: ContractStatus.GENERATED,
        pdfPath,
        issuedById,
      },
    });

    await this.notificationsService.notify({
      userId: application.studentId,
      type: NotificationType.CONTRACT,
      title: 'Shartnoma tayyor!',
      message: `${contractNumber} raqamli amaliyot shartnomangiz generatsiya qilindi. Hujjatlarim bo‘limidan yuklab olishingiz mumkin.`,
    });

    return contract;
  }

  async findAll(actor: AuthenticatedUser) {
    const where =
      actor.role === Role.STUDENT
        ? { application: { studentId: actor.id } }
        : actor.role === Role.COMPANY_MENTOR && actor.companyId
          ? { application: { companyId: actor.companyId } }
          : actor.role === Role.DEAN_OFFICE && actor.facultyId
            ? { application: { student: { facultyId: actor.facultyId } } }
            : actor.role === Role.HEAD_OF_DEPARTMENT && actor.departmentId
              ? { application: { student: { departmentId: actor.departmentId } } }
              : {};

    return this.prisma.contract.findMany({
      where,
      include: {
        application: {
          include: {
            student: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                studentProfile: true,
              },
            },
            company: { select: { id: true, name: true, tin: true } },
            practicePeriod: { select: { id: true, nameUz: true, startDate: true, endDate: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async verifyPublic(code: string) {
    const contract = await this.prisma.contract.findUnique({
      where: { verificationCode: code.toUpperCase() },
      include: {
        application: {
          include: {
            student: {
              select: {
                firstName: true,
                lastName: true,
                middleName: true,
                faculty: { select: { nameUz: true, nameEn: true } },
                department: { select: { nameUz: true, nameEn: true } },
                studentProfile: { select: { studentCode: true, groupName: true } },
              },
            },
            company: { select: { name: true, tin: true, address: true } },
            practicePeriod: {
              select: { nameUz: true, academicYear: true, startDate: true, endDate: true },
            },
          },
        },
      },
    });

    if (!contract) throw new NotFoundException('Contract not found');
    return contract;
  }

  async getPdfBuffer(id: string) {
    const contract = await this.prisma.contract.findUnique({ where: { id } });
    if (!contract || !contract.pdfPath) {
      throw new NotFoundException('Contract PDF not found');
    }
    const buffer = await this.storageService.readFile(contract.pdfPath);
    return { contractNumber: contract.contractNumber, buffer };
  }

  async revoke(actor: AuthenticatedUser, id: string) {
    const contract = await this.prisma.contract.findUnique({ where: { id } });
    if (!contract) throw new NotFoundException('Contract not found');

    const updated = await this.prisma.contract.update({
      where: { id },
      data: { status: ContractStatus.REVOKED },
    });

    await this.auditService.log({
      userId: actor.id,
      action: 'REVOKE_CONTRACT',
      entityType: 'Contract',
      entityId: id,
    });

    return updated;
  }

  private buildPdfBuffer(data: {
    contractNumber: string;
    verificationCode: string;
    verifyUrl: string;
    qrBuffer: Buffer;
    studentName: string;
    studentCode: string;
    groupName: string;
    facultyName: string;
    departmentName: string;
    companyName: string;
    companyAddress: string;
    companyTin: string;
    periodName: string;
    startDate: string;
    endDate: string;
    supervisorName: string;
  }): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc
        .fontSize(16)
        .font('Helvetica-Bold')
        .text('TASHKENT INTERNATIONAL UNIVERSITY', { align: 'center' });
      doc
        .fontSize(11)
        .font('Helvetica')
        .text('TALABALAR AMALIYOTI BO‘YICHA UCH TOMONLAMA SHARTNOMA', {
          align: 'center',
        });
      doc.moveDown(0.5);
      doc
        .fontSize(10)
        .text(`Shartnoma raqami: ${data.contractNumber}`, { align: 'center' });
      doc.moveDown(1.2);

      const rows: Array<[string, string]> = [
        ['Talaba (F.I.Sh.):', data.studentName],
        ['Talaba ID / Guruh:', `${data.studentCode} / ${data.groupName}`],
        ['Fakultet:', data.facultyName],
        ['Kafedra:', data.departmentName],
        ['Ilmiy rahbar:', data.supervisorName],
        ['Korxona / Tashkilot:', `${data.companyName} (STIR: ${data.companyTin})`],
        ['Korxona manzili:', data.companyAddress],
        ['Amaliyot davri:', `${data.periodName} (${data.startDate} — ${data.endDate})`],
      ];

      rows.forEach(([label, value]) => {
        doc.font('Helvetica-Bold').fontSize(10).text(label, { continued: true });
        doc.font('Helvetica').text(` ${value}`);
        doc.moveDown(0.4);
      });

      doc.moveDown(1);
      doc
        .fontSize(9.5)
        .text(
          'Ushbu hujjat Tashkent International University Amaliyot Boshqaruv Platformasi orqali elektron shakllantirilgan. ' +
            'Hujjatning haqiqiyligini o‘ng tomondagi QR-kodni skaner qilish orqali tekshirish mumkin.',
        );

      doc.moveDown(1.5);
      doc.image(data.qrBuffer, doc.page.width - 170, doc.y, { width: 110 });
      doc
        .fontSize(9)
        .text(`Verifikatsiya kodi: ${data.verificationCode}`)
        .text(`Havola: ${data.verifyUrl}`, { width: 320 });

      doc.moveDown(4);
      doc.text('Universitet vakili: ___________________     Korxona vakili: ___________________');
      doc.moveDown(1);
      doc.text('Talaba: ___________________');

      doc.end();
    });
  }
}
