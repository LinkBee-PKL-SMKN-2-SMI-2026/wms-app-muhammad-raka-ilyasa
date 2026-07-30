import 'dotenv/config';
import { PrismaClient, Role } from '../../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Mulai melakukan seeding data WMS...');

  // === 1. Create Admin User ===
  const hashedPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.users.upsert({
    where: { email: 'admin@wms.com' },
    update: {},
    create: {
      name: 'Admin WMS',
      email: 'admin@wms.com',
      password: hashedPassword,
      role: Role.ADMIN,
      isActive: true,
    },
  });
  console.log('✅ Created admin user:', admin.email);

  // === 2. Create Categories ===
  const categories = await Promise.all([
    prisma.categories.upsert({
      where: { name: 'Elektronik' },
      update: {},
      create: { name: 'Elektronik', description: 'Perangkat elektronik', isActive: true },
    }),
    prisma.categories.upsert({
      where: { name: 'Furniture' },
      update: {},
      create: { name: 'Furniture', description: 'Perabot kantor', isActive: true },
    }),
    prisma.categories.upsert({
      where: { name: 'ATK' },
      update: {},
      create: { name: 'ATK', description: 'Alat Tulis Kantor', isActive: true },
    }),
  ]);
  console.log('✅ Created 3 categories');

  // === 3. Create Locations ===
  const locations = await Promise.all([
    prisma.locations.upsert({
      where: { code: 'RAK-A1' },
      update: {},
      create: { name: 'Rak A1', code: 'RAK-A1', isActive: true },
    }),
    prisma.locations.upsert({
      where: { code: 'RAK-A2' },
      update: {},
      create: { name: 'Rak A2', code: 'RAK-A2', isActive: true },
    }),
    prisma.locations.upsert({
      where: { code: 'GUD-B1' },
      update: {},
      create: { name: 'Gudang B1', code: 'GUD-B1', isActive: true },
    }),
  ]);
  console.log('✅ Created 3 locations');

  // === 4. Create Products ===
  const productsData = [
    {
      name: 'Laptop Asus',
      sku: 'ELK-001',
      description: 'Laptop kerja',
      stock: 20,
      categoryId: categories[0].id,
      locationId: locations[0].id,
    },
    {
      name: 'Monitor LG 24 inch',
      sku: 'ELK-002',
      description: 'Monitor LED',
      stock: 15,
      categoryId: categories[0].id,
      locationId: locations[0].id,
    },
    {
      name: 'Meja Kerja',
      sku: 'FUR-001',
      description: 'Meja kayu',
      stock: 8,
      categoryId: categories[1].id,
      locationId: locations[1].id,
    },
    {
      name: 'Kursi Ergonomis',
      sku: 'FUR-002',
      description: 'Kursi kantor',
      stock: 12,
      categoryId: categories[1].id,
      locationId: locations[2].id,
    },
    {
      name: 'Pulpen Standard',
      sku: 'ATK-001',
      description: 'Pulpen biru',
      stock: 100,
      categoryId: categories[2].id,
      locationId: locations[2].id,
    },
  ];

  for (const p of productsData) {
    await prisma.products.upsert({
      where: { sku: p.sku },
      update: {},
      create: p,
    });
  }
  console.log('✅ Created 5 products');

  console.log('🎉 Seeding WMS selesai!');
}

main()
  .catch((e) => {
    console.error('❌ Error saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });