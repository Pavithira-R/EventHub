import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting EventHub database seeding...');

  // Hash passwords securely
  const studentPasswordHash = await bcrypt.hash('password123', 10);
  const organizerPasswordHash = await bcrypt.hash('organizer123', 10);

  // Clean existing tables (in reverse relation order)
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();

  // 1. Create Student Account
  const student = await prisma.user.create({
    data: {
      name: 'Pavithira Rajendran',
      email: 'student@kln.ac.lk',
      password: studentPasswordHash,
      phone: '+94 77 123 4567',
      role: 'student',
      faculty: 'Faculty of Computing & Technology',
      bio: 'Software Engineering undergraduate at University of Kelaniya.',
      avatarUrl:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
    },
  });
  console.log(`👤 Created Student: ${student.email} (${student.id})`);

  // 2. Create Organizer Account
  const organizer = await prisma.user.create({
    data: {
      name: 'CSSS Society Admin',
      email: 'organizer@kln.ac.lk',
      password: organizerPasswordHash,
      phone: '+94 71 987 6543',
      role: 'organizer',
      faculty: 'Computer Science Students Society',
      bio: 'Official organizer for university hackathons, workshops, and tech seminars.',
      avatarUrl:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
    },
  });
  console.log(`👤 Created Organizer: ${organizer.email} (${organizer.id})`);

  // 3. Create Events across categories
  const eventsData = [
    {
      title: 'University Hackathon & CodeFest 2027',
      description:
        'Join us for the premier 24-hour hackathon at University of Kelaniya! Team up with fellow developers, build cutting-edge solutions in AI, Web3, and Mobile, and win prizes worth over Rs. 200,000. Mentorship, food, and swag kits provided.',
      category: 'Technology',
      date: 'Oct 25, 2027',
      time: '09:00 AM - 05:00 PM',
      location: 'Main Auditorium, University of Kelaniya',
      price: 0,
      image:
        'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80',
      totalSeats: 120,
      availableSeats: 45,
      featured: true,
      organizerId: organizer.id,
    },
    {
      title: 'AI & Machine Learning Academic Symposium',
      description:
        'Research presentations and keynote lectures by leading international professors and industry AI researchers. Certificates of participation awarded.',
      category: 'Education',
      date: 'Nov 05, 2027',
      time: '09:30 AM - 03:30 PM',
      location: 'Faculty of Science Auditorium',
      price: 200,
      image:
        'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80',
      totalSeats: 80,
      availableSeats: 35,
      featured: true,
      organizerId: organizer.id,
    },
    {
      title: 'Kelaniya Career Fair & Industry Expo 2027',
      description:
        'Meet top recruiters from over 50 leading software companies, banks, and engineering firms. On-site walk-in interviews and CV clinics.',
      category: 'Business',
      date: 'Nov 10, 2027',
      time: '08:30 AM - 05:00 PM',
      location: 'University Gymnasium Complex',
      price: 0,
      image:
        'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=800&q=80',
      totalSeats: 300,
      availableSeats: 180,
      featured: false,
      organizerId: organizer.id,
    },
    {
      title: 'Inter-Faculty Badminton Championship 2027',
      description:
        'The biggest indoor sports battle of the semester. Witness top faculty shuttlers compete for the coveted Chancellor Trophy in singles and doubles categories.',
      category: 'Sports',
      date: 'Nov 18, 2027',
      time: '08:00 AM - 04:00 PM',
      location: 'Indoor Sports Hall, UoK',
      price: 0,
      image:
        'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=80',
      totalSeats: 200,
      availableSeats: 120,
      featured: false,
      organizerId: organizer.id,
    },
    {
      title: 'Acoustic Beats - Annual Campus Unplugged',
      description:
        'An evening filled with soothing acoustic rhythms, live vocals, and campus talent under the stars. Enjoy complimentary hot beverages and snack stalls by student entrepreneurs.',
      category: 'Music',
      date: 'Nov 22, 2027',
      time: '06:30 PM - 10:00 PM',
      location: 'Open Air Amphitheatre',
      price: 500,
      image:
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80',
      totalSeats: 250,
      availableSeats: 90,
      featured: true,
      organizerId: organizer.id,
    },
  ];

  const createdEvents = [];
  for (const evt of eventsData) {
    const created = await prisma.event.create({ data: evt });
    createdEvents.push(created);
  }
  console.log(`🎉 Created ${createdEvents.length} events across multiple categories`);

  // 4. Create Initial Bookings for the Student
  const booking1 = await prisma.booking.create({
    data: {
      bookingRef: 'EH-BK-9182',
      userId: student.id,
      eventId: createdEvents[0].id,
      ticketsCount: 2,
      totalAmount: 0,
      status: 'confirmed',
      bookingDate: 'Sep 10, 2026',
      customerName: student.name,
      customerEmail: student.email,
      customerPhone: student.phone,
    },
  });

  const booking2 = await prisma.booking.create({
    data: {
      bookingRef: 'EH-BK-8841',
      userId: student.id,
      eventId: createdEvents[4].id,
      ticketsCount: 1,
      totalAmount: 500,
      status: 'confirmed',
      bookingDate: 'Sep 12, 2026',
      customerName: student.name,
      customerEmail: student.email,
      customerPhone: student.phone,
    },
  });

  console.log(`🎟️ Created 2 initial student bookings: ${booking1.bookingRef}, ${booking2.bookingRef}`);
  console.log('✅ EventHub database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
