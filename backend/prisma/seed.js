const { PrismaClient } = require('@prisma/client');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const dotenv = require('dotenv');

dotenv.config();

const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding Database...');

  // 1. Setup Admin User
  const admin = await prisma.user.upsert({
    where: { email: 'admin@precision.local' },
    update: {},
    create: {
      email: 'admin@precision.local',
      name: 'System Administrator',
      role: 'ADMIN',
      passwordHash: 'dummy_hash_123',
    },
  });

  // 2. Setup Categories
  const categoryNames = [
    { name: 'Hardware Components', description: 'Internal computer parts and structural hardware' },
    { name: 'Peripherals', description: 'Mice, Keyboards, External Monitors' },
    { name: 'Office Furniture', description: 'Desks, Chairs, and Lighting' },
    { name: 'Audio Equipment', description: 'Headphones, Speakers, Studio Gear' },
    { name: 'Network Gear', description: 'Routers, Switches, Cables' }
  ];

  const categories = {};
  for (const cat of categoryNames) {
    const created = await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: { name: cat.name, description: cat.description }
    });
    categories[created.name] = created.id;
  }

  // 3. Generate 50 Products
  const productsToCreate = [
    // Hardware Components
    { name: "Titanium Framework X", sku: "HW-001", price: 499.99, stockQuantity: 45, categoryId: categories['Hardware Components'] },
    { name: "Silicon Wafer Base", sku: "HW-002", price: 129.50, stockQuantity: 120, categoryId: categories['Hardware Components'] },
    { name: "Copper Heat Sink Pro", sku: "HW-003", price: 45.00, stockQuantity: 0, categoryId: categories['Hardware Components'] }, // Out of stock
    { name: "Thermal Paste Tube", sku: "HW-004", price: 12.99, stockQuantity: 340, categoryId: categories['Hardware Components'] },
    { name: "ATX Motherboard XT", sku: "HW-005", price: 299.00, stockQuantity: 15, categoryId: categories['Hardware Components'] },
    { name: "Hyper-threading CPU Cooler", sku: "HW-006", price: 89.99, stockQuantity: 8, categoryId: categories['Hardware Components'] }, // Low stock
    { name: "NVMe 1TB SSD", sku: "HW-007", price: 149.99, stockQuantity: 65, categoryId: categories['Hardware Components'] },
    { name: "DDR5 32GB RAM Kit", sku: "HW-008", price: 199.99, stockQuantity: 40, categoryId: categories['Hardware Components'] },
    { name: "Custom PCIe Riser", sku: "HW-009", price: 29.99, stockQuantity: 210, categoryId: categories['Hardware Components'] },
    { name: "Power Supply 850W Gold", sku: "HW-010", price: 159.00, stockQuantity: 25, categoryId: categories['Hardware Components'] },

    // Peripherals
    { name: "Mechanical Keyboard Pro", sku: "PR-001", price: 149.99, stockQuantity: 30, categoryId: categories['Peripherals'] },
    { name: "Ergonomic Laser Mouse", sku: "PR-002", price: 79.99, stockQuantity: 55, categoryId: categories['Peripherals'] },
    { name: "4K IPS Monitor 27\"", sku: "PR-003", price: 349.00, stockQuantity: 18, categoryId: categories['Peripherals'] },
    { name: "USB-C Desktop Hub", sku: "PR-004", price: 45.50, stockQuantity: 110, categoryId: categories['Peripherals'] },
    { name: "Ultrawide Curved Monitor 34\"", sku: "PR-005", price: 799.00, stockQuantity: 5, categoryId: categories['Peripherals'] }, // Low stock
    { name: "Wireless Trackball", sku: "PR-006", price: 65.00, stockQuantity: 0, categoryId: categories['Peripherals'] }, // OOS
    { name: "Webcam 1080p HD", sku: "PR-007", price: 89.99, stockQuantity: 75, categoryId: categories['Peripherals'] },
    { name: "Dual Monitor Arm", sku: "PR-008", price: 119.00, stockQuantity: 42, categoryId: categories['Peripherals'] },
    { name: "Microphone Boom Arm", sku: "PR-009", price: 49.99, stockQuantity: 22, categoryId: categories['Peripherals'] },
    { name: "Extended Mouse Pad", sku: "PR-010", price: 24.99, stockQuantity: 250, categoryId: categories['Peripherals'] },

    // Office Furniture
    { name: "Lumbar Master Executive Chair", sku: "OF-001", price: 499.00, stockQuantity: 12, categoryId: categories['Office Furniture'] },
    { name: "Electric Standing Desk", sku: "OF-002", price: 599.99, stockQuantity: 8, categoryId: categories['Office Furniture'] },
    { name: "Nordic Desk Lamp", sku: "OF-003", price: 129.00, stockQuantity: 45, categoryId: categories['Office Furniture'] },
    { name: "Filing Cabinet Steel", sku: "OF-004", price: 199.00, stockQuantity: 30, categoryId: categories['Office Furniture'] },
    { name: "Acoustic Room Divider", sku: "OF-005", price: 349.00, stockQuantity: 15, categoryId: categories['Office Furniture'] },
    { name: "Under-desk Footrest", sku: "OF-006", price: 35.00, stockQuantity: 88, categoryId: categories['Office Furniture'] },
    { name: "Monitor Riser Stand", sku: "OF-007", price: 45.00, stockQuantity: 120, categoryId: categories['Office Furniture'] },
    { name: "Ergonomic Stool", sku: "OF-008", price: 159.00, stockQuantity: 4, categoryId: categories['Office Furniture'] }, // Low stock
    { name: "Cable Management Tray", sku: "OF-009", price: 29.99, stockQuantity: 310, categoryId: categories['Office Furniture'] },
    { name: "Conference Table Wood", sku: "OF-010", price: 1299.00, stockQuantity: 2, categoryId: categories['Office Furniture'] },

    // Audio Equipment
    { name: "Sonic Pulse Speakers", sku: "AU-001", price: 199.99, stockQuantity: 60, categoryId: categories['Audio Equipment'] },
    { name: "Studio Reference Headphones", sku: "AU-002", price: 299.00, stockQuantity: 25, categoryId: categories['Audio Equipment'] },
    { name: "Dynamic USB Microphone", sku: "AU-003", price: 149.00, stockQuantity: 0, categoryId: categories['Audio Equipment'] }, // OOS
    { name: "Audio Interface 2x2", sku: "AU-004", price: 189.00, stockQuantity: 18, categoryId: categories['Audio Equipment'] },
    { name: "XLR Cable 10ft", sku: "AU-005", price: 19.99, stockQuantity: 400, categoryId: categories['Audio Equipment'] },
    { name: "Pop Filter Mesh", sku: "AU-006", price: 15.00, stockQuantity: 150, categoryId: categories['Audio Equipment'] },
    { name: "Soundproofing Foam Panels (12k)", sku: "AU-007", price: 49.99, stockQuantity: 80, categoryId: categories['Audio Equipment'] },
    { name: "Bluetooth Earbuds Pro", sku: "AU-008", price: 129.00, stockQuantity: 140, categoryId: categories['Audio Equipment'] },
    { name: "Desktop Amplifier Mini", sku: "AU-009", price: 89.00, stockQuantity: 34, categoryId: categories['Audio Equipment'] },
    { name: "Subwoofer Unit 8\"", sku: "AU-010", price: 249.00, stockQuantity: 14, categoryId: categories['Audio Equipment'] },

    // Network Gear
    { name: "Gigabit Switch 16-Port", sku: "NW-001", price: 129.00, stockQuantity: 22, categoryId: categories['Network Gear'] },
    { name: "WiFi 6 Mesh Router System", sku: "NW-002", price: 299.00, stockQuantity: 15, categoryId: categories['Network Gear'] },
    { name: "Cat6 Ethernet Cable (50ft)", sku: "NW-003", price: 24.99, stockQuantity: 500, categoryId: categories['Network Gear'] },
    { name: "Server Rack 12U", sku: "NW-004", price: 399.00, stockQuantity: 8, categoryId: categories['Network Gear'] },
    { name: "Patch Panel 24-Port", sku: "NW-005", price: 49.00, stockQuantity: 45, categoryId: categories['Network Gear'] },
    { name: "Uninterruptible Power Supply (UPS)", sku: "NW-006", price: 199.00, stockQuantity: 12, categoryId: categories['Network Gear'] },
    { name: "Fiber Optic Transceiver", sku: "NW-007", price: 65.00, stockQuantity: 0, categoryId: categories['Network Gear'] }, // OOS
    { name: "Firewall Security Appliance", sku: "NW-008", price: 899.00, stockQuantity: 5, categoryId: categories['Network Gear'] }, // Low Stock
    { name: "PCIe WiFi AdapterCard", sku: "NW-009", price: 45.00, stockQuantity: 80, categoryId: categories['Network Gear'] },
    { name: "Cable Crimper Tool", sku: "NW-010", price: 29.99, stockQuantity: 65, categoryId: categories['Network Gear'] }
  ];

  // We loop to check existence by SKU so it's idempotent
  for (const prod of productsToCreate) {
    const existingProduct = await prisma.product.findUnique({
      where: { sku: prod.sku }
    });

    if (!existingProduct) {
      await prisma.product.create({
        data: prod
      });
    }
  }

  console.log('Successfully seeded database with 50 products and 5 categories!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
