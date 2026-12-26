import { Locale, PracticeType, PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Password123!';

async function main() {
  console.log('Seeding TIU Practice Management System database...');

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // 1. Faculty (1 Faculty)
  const faculty = await prisma.faculty.upsert({
    where: { code: 'FIT' },
    update: {
      nameUz: 'Axborot texnologiyalari fakulteti',
      nameRu: 'Факультет информационных технологий',
      nameEn: 'Faculty of Information Technology',
      isActive: true,
    },
    create: {
      code: 'FIT',
      nameUz: 'Axborot texnologiyalari fakulteti',
      nameRu: 'Факультет информационных технологий',
      nameEn: 'Faculty of Information Technology',
      isActive: true,
    },
  });

  // 2. Departments (2 Departments)
  const deptSe = await prisma.department.upsert({
    where: { code: 'SE' },
    update: {
      facultyId: faculty.id,
      nameUz: 'Dasturiy injiniring kafedrasi',
      nameRu: 'Кафедра программной инженерии',
      nameEn: 'Department of Software Engineering',
      isActive: true,
    },
    create: {
      facultyId: faculty.id,
      code: 'SE',
      nameUz: 'Dasturiy injiniring kafedrasi',
      nameRu: 'Кафедра программной инженерии',
      nameEn: 'Department of Software Engineering',
      isActive: true,
    },
  });

  const deptCs = await prisma.department.upsert({
    where: { code: 'CS' },
    update: {
      facultyId: faculty.id,
      nameUz: 'Kiberxavfsizlik va kompyuter fanlari kafedrasi',
      nameRu: 'Кафедра кибербезопасности и компьютерных наук',
      nameEn: 'Department of Cybersecurity and Computer Science',
      isActive: true,
    },
    create: {
      facultyId: faculty.id,
      code: 'CS',
      nameUz: 'Kiberxavfsizlik va kompyuter fanlari kafedrasi',
      nameRu: 'Кафедра кибербезопасности и компьютерных наук',
      nameEn: 'Department of Cybersecurity and Computer Science',
      isActive: true,
    },
  });

  // 3. Practice Period (1 PracticePeriod)
  const existingPeriod = await prisma.practicePeriod.findFirst({
    where: {
      facultyId: faculty.id,
      academicYear: '2026-2027',
      practiceType: PracticeType.INDUSTRIAL,
    },
  });

  const practicePeriod = existingPeriod
    ? await prisma.practicePeriod.update({
        where: { id: existingPeriod.id },
        data: {
          nameUz: 'Ishlab chiqarish amaliyoti (Bahorgi semestr)',
          nameRu: 'Производственная практика (Весенний семестр)',
          nameEn: 'Industrial Practice (Spring Semester)',
          startDate: new Date('2027-02-01T00:00:00.000Z'),
          endDate: new Date('2027-05-15T23:59:59.000Z'),
          applicationDeadline: new Date('2027-01-25T23:59:59.000Z'),
          isActive: true,
        },
      })
    : await prisma.practicePeriod.create({
        data: {
          facultyId: faculty.id,
          nameUz: 'Ishlab chiqarish amaliyoti (Bahorgi semestr)',
          nameRu: 'Производственная практика (Весенний семестр)',
          nameEn: 'Industrial Practice (Spring Semester)',
          practiceType: PracticeType.INDUSTRIAL,
          academicYear: '2026-2027',
          startDate: new Date('2027-02-01T00:00:00.000Z'),
          endDate: new Date('2027-05-15T23:59:59.000Z'),
          applicationDeadline: new Date('2027-01-25T23:59:59.000Z'),
          isActive: true,
        },
      });

  // 4. Companies (2 Companies) with PracticeSlots
  const companyUzum = await prisma.company.upsert({
    where: { tin: '309123456' },
    update: {
      name: 'Uzum Tech LLC',
      industry: 'FinTech & E-Commerce',
      address: 'Toshkent sh., Shayxontohur tumani, Navoiy ko‘chasi, 18',
      city: 'Tashkent',
      website: 'https://uzum.uz',
      contactName: 'Dilshod Karimov',
      contactPhone: '+998901234567',
      contactEmail: 'hr@uzum.uz',
      isVerified: true,
      isActive: true,
    },
    create: {
      name: 'Uzum Tech LLC',
      tin: '309123456',
      industry: 'FinTech & E-Commerce',
      address: 'Toshkent sh., Shayxontohur tumani, Navoiy ko‘chasi, 18',
      city: 'Tashkent',
      website: 'https://uzum.uz',
      contactName: 'Dilshod Karimov',
      contactPhone: '+998901234567',
      contactEmail: 'hr@uzum.uz',
      isVerified: true,
      isActive: true,
    },
  });

  const companyEpam = await prisma.company.upsert({
    where: { tin: '308654321' },
    update: {
      name: 'EPAM Systems Uzbekistan',
      industry: 'Software Engineering & Consulting',
      address: 'Toshkent sh., Mirzo Ulug‘bek tumani, Tepamasjid ko‘chasi, 4',
      city: 'Tashkent',
      website: 'https://epam.com',
      contactName: 'Malika Rustamova',
      contactPhone: '+998907654321',
      contactEmail: 'talent-uz@epam.com',
      isVerified: true,
      isActive: true,
    },
    create: {
      name: 'EPAM Systems Uzbekistan',
      tin: '308654321',
      industry: 'Software Engineering & Consulting',
      address: 'Toshkent sh., Mirzo Ulug‘bek tumani, Tepamasjid ko‘chasi, 4',
      city: 'Tashkent',
      website: 'https://epam.com',
      contactName: 'Malika Rustamova',
      contactPhone: '+998907654321',
      contactEmail: 'talent-uz@epam.com',
      isVerified: true,
      isActive: true,
    },
  });

  const ensureSlot = async (params: {
    companyId: string;
    practicePeriodId: string;
    departmentId: string;
    titleEn: string;
    titleUz: string;
    titleRu: string;
    description: string;
    quota: number;
  }) => {
    const existing = await prisma.practiceSlot.findFirst({
      where: {
        companyId: params.companyId,
        practicePeriodId: params.practicePeriodId,
        titleEn: params.titleEn,
      },
    });
    if (existing) {
      return prisma.practiceSlot.update({
        where: { id: existing.id },
        data: {
          departmentId: params.departmentId,
          titleUz: params.titleUz,
          titleRu: params.titleRu,
          description: params.description,
          quota: params.quota,
          isActive: true,
        },
      });
    }
    return prisma.practiceSlot.create({
      data: {
        companyId: params.companyId,
        practicePeriodId: params.practicePeriodId,
        departmentId: params.departmentId,
        titleUz: params.titleUz,
        titleRu: params.titleRu,
        titleEn: params.titleEn,
        description: params.description,
        quota: params.quota,
        isActive: true,
      },
    });
  };

  await ensureSlot({
    companyId: companyUzum.id,
    practicePeriodId: practicePeriod.id,
    departmentId: deptSe.id,
    titleUz: 'Backend dasturlash stajyori (Node.js / NestJS)',
    titleRu: 'Стажер Backend-разработчик (Node.js / NestJS)',
    titleEn: 'Backend Engineering Intern (Node.js / NestJS)',
    description: 'Microservices, PostgreSQL, Redis, and REST API development.',
    quota: 10,
  });

  await ensureSlot({
    companyId: companyEpam.id,
    practicePeriodId: practicePeriod.id,
    departmentId: deptCs.id,
    titleUz: 'Cloud & DevSecOps amaliyotchisi',
    titleRu: 'Стажер Cloud & DevSecOps',
    titleEn: 'Cloud & DevSecOps Intern',
    description: 'CI/CD pipelines, Kubernetes, and security auditing.',
    quota: 8,
  });

  // 5. 7 Demo Users (one for each of the 7 roles)
  const demoUsers: Array<{
    email: string;
    firstName: string;
    lastName: string;
    role: Role;
    locale: Locale;
    phone: string;
    facultyId?: string;
    departmentId?: string;
    companyId?: string;
  }> = [
    {
      email: 'student@tiu.uz',
      firstName: 'Azizbek',
      lastName: 'Toshmatov',
      role: Role.STUDENT,
      locale: Locale.uz,
      phone: '+998901110001',
      facultyId: faculty.id,
      departmentId: deptSe.id,
    },
    {
      email: 'supervisor@tiu.uz',
      firstName: 'Sardor',
      lastName: 'Rahimov',
      role: Role.SUPERVISOR,
      locale: Locale.uz,
      phone: '+998901110002',
      facultyId: faculty.id,
      departmentId: deptSe.id,
    },
    {
      email: 'head@tiu.uz',
      firstName: 'Bahodir',
      lastName: 'Alimov',
      role: Role.HEAD_OF_DEPARTMENT,
      locale: Locale.uz,
      phone: '+998901110003',
      facultyId: faculty.id,
      departmentId: deptSe.id,
    },
    {
      email: 'dean@tiu.uz',
      firstName: 'Gulnora',
      lastName: 'Karimova',
      role: Role.DEAN_OFFICE,
      locale: Locale.uz,
      phone: '+998901110004',
      facultyId: faculty.id,
    },
    {
      email: 'career@tiu.uz',
      firstName: 'Jamshid',
      lastName: 'Nazarov',
      role: Role.CAREER_CENTER,
      locale: Locale.uz,
      phone: '+998901110005',
    },
    {
      email: 'mentor@tiu.uz',
      firstName: 'Dilshod',
      lastName: 'Karimov',
      role: Role.COMPANY_MENTOR,
      locale: Locale.uz,
      phone: '+998901110006',
      companyId: companyUzum.id,
    },
    {
      email: 'admin@tiu.uz',
      firstName: 'System',
      lastName: 'Administrator',
      role: Role.ADMIN,
      locale: Locale.en,
      phone: '+998901110007',
    },
  ];

  for (const u of demoUsers) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        passwordHash,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        locale: u.locale,
        phone: u.phone,
        isActive: true,
        facultyId: u.facultyId ?? null,
        departmentId: u.departmentId ?? null,
        companyId: u.companyId ?? null,
      },
      create: {
        email: u.email,
        passwordHash,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        locale: u.locale,
        phone: u.phone,
        isActive: true,
        facultyId: u.facultyId ?? null,
        departmentId: u.departmentId ?? null,
        companyId: u.companyId ?? null,
      },
    });

    if (u.role === Role.STUDENT) {
      await prisma.studentProfile.upsert({
        where: { userId: user.id },
        update: {
          studentCode: 'TIU-2024-001',
          facultyId: faculty.id,
          departmentId: deptSe.id,
          groupName: 'SE-24-01',
          courseYear: 3,
          gpa: 3.85,
          admissionYear: 2024,
        },
        create: {
          userId: user.id,
          studentCode: 'TIU-2024-001',
          facultyId: faculty.id,
          departmentId: deptSe.id,
          groupName: 'SE-24-01',
          courseYear: 3,
          gpa: 3.85,
          admissionYear: 2024,
        },
      });
    }
  }

  console.log('Seed completed successfully (1 Faculty, 2 Departments, 1 PracticePeriod, 2 Companies, 2 PracticeSlots, 7 Users).');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
