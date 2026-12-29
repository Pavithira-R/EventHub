import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '../../src/components/common/ScreenContainer';
import { AppCard } from '../../src/components/common/AppCard';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorState } from '../../src/components/common/ErrorState';
import { StatusBadge } from '../../src/components/common/StatusBadge';
import { BookingService } from '../../src/services/bookingService';
import { EventService } from '../../src/services/eventService';
import { useAuth } from '../../src/context/AuthContext';
import { BookingItem } from '../../src/types';
import { getErrorMessage } from '../../src/utils/errors';
import { Colors } from '../../src/constants/Colors';
import { BorderRadius, Shadows, Spacing, Typography } from '../../src/constants/Theme';

export default function EventBookingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const userId = user?.id;
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  // Check-ins are not saved by the backend yet, so they last while the screen is open
  const [checkedInIds, setCheckedInIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!userId) return;
    try {
      const eventIds = id
        ? [id]
        : (await EventService.getOrganizerEvents(userId)).map((event) => event.id);
      setBookings(await BookingService.getEventBookings(eventIds));
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setLoading(false);
  }, [id, userId]);

  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, [loadBookings])
  );

  const toggleCheckIn = (bookingId: string) =>
    setCheckedInIds((ids) =>
      ids.includes(bookingId) ? ids.filter((i) => i !== bookingId) : [...ids, bookingId]
    );

  const countSeats = (list: BookingItem[]) =>
    list.reduce((total, booking) => total + booking.ticketsCount, 0);

  const confirmed = bookings.filter((booking) => booking.status === 'confirmed');
  const checkedIn = confirmed.filter((booking) => checkedInIds.includes(booking.id));

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Attendee & Booking List</Text>
        <Text style={styles.subtitle}>
          {id ? bookings[0]?.eventTitle ?? 'Bookings for this event' : 'All your events'}
        </Text>
      </View>

      {/* Summary KPI Bar */}
      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiNumber}>{confirmed.length}</Text>
          <Text style={styles.kpiLabel}>Registrations</Text>
        </View>
        <View style={styles.kpiDivider} />
        <View style={styles.kpiBox}>
          <Text style={styles.kpiNumber}>{countSeats(confirmed)}</Text>
          <Text style={styles.kpiLabel}>Booked Seats</Text>
        </View>
        <View style={styles.kpiDivider} />
        <View style={styles.kpiBox}>
          <Text style={[styles.kpiNumber, { color: Colors.success }]}>{countSeats(checkedIn)}</Text>
          <Text style={styles.kpiLabel}>Checked In</Text>
        </View>
      </View>

      <Text style={styles.listHeading}>Attendee Roster ({bookings.length})</Text>

      {loading ? (
        <ActivityIndicator size="large" color={Colors.primary} style={styles.loader} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadBookings} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No Bookings Yet"
          description="Bookings appear here as soon as someone reserves a seat."
        />
      ) : (
        bookings.map((item) => {
          const isCancelled = item.status === 'cancelled';
          const isCheckedIn = checkedInIds.includes(item.id);

          return (
            <AppCard key={item.id} style={styles.attendeeCard}>
              <View style={styles.cardHeader}>
                <View style={styles.nameBlock}>
                  <Text style={styles.customerName}>{item.customerName}</Text>
                  <Text style={styles.customerEmail}>{item.customerEmail}</Text>
                  {id ? null : <Text style={styles.customerEmail}>{item.eventTitle}</Text>}
                </View>

                <StatusBadge
                  label={
                    isCancelled
                      ? 'Cancelled'
                      : isCheckedIn
                      ? 'Checked-In'
                      : 'Confirmed'
                  }
                  status={
                    isCancelled
                      ? 'error'
                      : isCheckedIn
                      ? 'success'
                      : 'primary'
                  }
                />
              </View>

              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <Ionicons name="ticket-outline" size={14} color={Colors.primary} />
                  <Text style={styles.metaText}>{item.ticketsCount} Seat(s)</Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons name="pricetag-outline" size={14} color={Colors.secondaryDark} />
                  <Text style={styles.metaText}>{item.bookingRef}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons name="time-outline" size={14} color={Colors.textMuted} />
                  <Text style={styles.metaText}>{item.bookingDate}</Text>
                </View>
              </View>

              <View style={styles.footerRow}>
                <View style={styles.phoneBlock}>
                  <Ionicons name="call-outline" size={13} color={Colors.textSecondary} />
                  <Text style={styles.phoneText}>{item.customerPhone || 'Not provided'}</Text>
                </View>

                {!isCancelled ? (
                  <TouchableOpacity
                    style={[
                      styles.checkInBtn,
                      isCheckedIn && styles.checkInBtnActive,
                    ]}
                    onPress={() => toggleCheckIn(item.id)}
                  >
                    <Ionicons
                      name={isCheckedIn ? 'checkmark-circle' : 'radio-button-off'}
                      size={16}
                      color={isCheckedIn ? Colors.success : Colors.primary}
                    />
                    <Text
                      style={[
                        styles.checkInText,
                        isCheckedIn && styles.checkInTextActive,
                      ]}
                    >
                      {isCheckedIn ? 'Checked In' : 'Check In'}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.cancelledNotice}>Reservation Void</Text>
                )}
              </View>
            </AppCard>
          );
        })
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  header: {
    marginBottom: Spacing.md,
  },
  title: {
    ...Typography.h2,
  },
  subtitle: {
    ...Typography.subtitle,
    marginTop: 2,
  },
  kpiContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: Spacing.md,
    ...Shadows.sm,
  },
  kpiBox: {
    flex: 1,
    alignItems: 'center',
  },
  kpiNumber: {
    ...Typography.h2,
    fontSize: 22,
    color: Colors.primary,
  },
  kpiLabel: {
    ...Typography.caption,
    marginTop: 2,
  },
  kpiDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
  },
  listHeading: {
    ...Typography.h3,
    fontSize: 17,
    marginBottom: Spacing.xs,
  },
  loader: {
    marginVertical: Spacing.xl,
  },
  attendeeCard: {
    marginBottom: Spacing.sm,
    ...Shadows.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.xs,
  },
  nameBlock: {
    flex: 1,
    marginRight: Spacing.xs,
  },
  customerName: {
    ...Typography.body,
    fontWeight: '700',
  },
  customerEmail: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
  },
  phoneBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  phoneText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  checkInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  checkInBtnActive: {
    backgroundColor: Colors.successLight,
  },
  checkInText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primary,
  },
  checkInTextActive: {
    color: Colors.success,
  },
  cancelledNotice: {
    ...Typography.caption,
    color: Colors.error,
    fontWeight: '600',
  },
});
