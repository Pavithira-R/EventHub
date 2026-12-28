import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { UserRole } from '../types';

export interface RegisterDTO {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role?: UserRole;
  faculty?: string;
  bio?: string;
}

export interface LoginDTO {
  email: string;
  password: string;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  faculty?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export const AuthService = {
  async findUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
  },

  async findUserById(id: string) {
    return prisma.user.findUnique({
      where: { id },
    });
  },

  getSafeUser(user: any): SafeUser {
    const { password, ...safe } = user;
    return safe;
  },

  async register(dto: RegisterDTO): Promise<{ user: SafeUser; token: string }> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const existing = await this.findUserByEmail(normalizedEmail);
    if (existing) {
      throw { status: 409, message: 'An account with this email address already exists.' };
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const newUser = await prisma.user.create({
      data: {
        name: dto.name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        phone: dto.phone?.trim() || '+94 77 000 0000',
        role: dto.role || 'student',
        faculty:
          dto.faculty ||
          (dto.role === 'organizer' ? 'Student Society' : 'University of Kelaniya'),
        bio:
          dto.bio ||
          (dto.role === 'organizer'
            ? 'Event organizer at University of Kelaniya'
            : 'Student at University of Kelaniya'),
        avatarUrl:
          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
      },
    });

    const token = `eh_token_${newUser.id}_${Buffer.from(newUser.email).toString('base64')}`;

    return {
      user: this.getSafeUser(newUser),
      token,
    };
  },

  async login(dto: LoginDTO): Promise<{ user: SafeUser; token: string }> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.findUserByEmail(normalizedEmail);

    if (!user) {
      throw { status: 401, message: 'Invalid email or password.' };
    }

    const isValid = await bcrypt.compare(dto.password, user.password);
    if (!isValid) {
      throw { status: 401, message: 'Invalid email or password.' };
    }

    const token = `eh_token_${user.id}_${Buffer.from(user.email).toString('base64')}`;

    return {
      user: this.getSafeUser(user),
      token,
    };
  },

  async updateProfile(
    userId: string,
    updates: Partial<Pick<RegisterDTO, 'name' | 'phone' | 'faculty' | 'bio' | 'email'>>
  ): Promise<SafeUser> {
    const existing = await this.findUserById(userId);
    if (!existing) {
      throw { status: 404, message: 'User not found.' };
    }

    if (
      updates.email &&
      updates.email.toLowerCase() !== existing.email.toLowerCase()
    ) {
      const emailTaken = await this.findUserByEmail(updates.email);
      if (emailTaken && emailTaken.id !== userId) {
        throw {
          status: 409,
          message: 'This email address is already in use by another account.',
        };
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(updates.name && { name: updates.name.trim() }),
        ...(updates.email && { email: updates.email.trim().toLowerCase() }),
        ...(updates.phone && { phone: updates.phone.trim() }),
        ...(updates.faculty !== undefined && { faculty: updates.faculty }),
        ...(updates.bio !== undefined && { bio: updates.bio }),
      },
    });

    return this.getSafeUser(updatedUser);
  },
};
