import { Response, NextFunction } from 'express';
import { BookingService } from '../services/bookingService';
import { AuthenticatedRequest } from '../types';

export const bookingController = {
  async getAllBookings(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const bookings = await BookingService.getAllBookings(req.user);
      res.status(200).json({
        success: true,
        count: bookings.length,
        data: bookings,
      });
    } catch (error) {
      next(error);
    }
  },

  async getBookingById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await BookingService.getBookingById(req.params.id, req.user);
      res.status(200).json({
        success: true,
        data: booking,
      });
    } catch (error) {
      next(error);
    }
  },

  async createBooking(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Authentication required.' });
        return;
      }

      const booking = await BookingService.createBooking(req.body, req.user);
      res.status(201).json({
        success: true,
        message: 'Booking created successfully.',
        data: booking,
      });
    } catch (error) {
      next(error);
    }
  },

  async cancelBooking(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Authentication required.' });
        return;
      }

      const booking = await BookingService.cancelBooking(req.params.id, req.user);
      res.status(200).json({
        success: true,
        message: `Booking '${req.params.id}' cancelled successfully.`,
        data: booking,
      });
    } catch (error) {
      next(error);
    }
  },
};
