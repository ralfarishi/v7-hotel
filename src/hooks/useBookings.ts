import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  confirmBooking,
  rejectBooking,
  cancelBooking,
  checkInBooking,
  checkOutBooking,
  createWalkInBooking,
  getBookings,
} from "@/actions/bookings";

export type BookingWithDetails = {
  id: string;
  guestId: string;
  roomId: string;
  profileId: string | null;
  checkInDate: string;
  checkOutDate: string;
  actualCheckIn: string | null;
  actualCheckOut: string | null;
  status: "pending" | "confirmed" | "checked_in" | "checked_out" | "cancelled";
  source: "online" | "walk_in";
  bookingRef: string;
  totalPrice: string;
  depositAmount: string | null;
  paymentStatus: "unpaid" | "deposit_paid" | "fully_paid" | "refunded";
  lateCheckoutFee: string | null;
  createdAt: string;
  updatedAt: string;
  guests: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  } | null;
  rooms: {
    id: string;
    roomNumber: string;
    floor: number;
    status: string;
    room_types: {
      name: string;
      basePrice: string;
    } | null;
  } | null;
  extraCharges: {
    id: string;
    amount: string;
    description: string;
    chargeType: string;
    createdAt: string;
  }[];
  paymentRecords: {
    id: string;
    amount: string;
    paymentType: string;
    referenceId: string | null;
    createdAt: string;
  }[];
};

export function useBookings() {
  const queryClient = useQueryClient();

  // Query to fetch all bookings with guest and room details using Drizzle Server Action
  const { data: bookings, isLoading: isLoadingBookings, error: bookingsError, refetch: refetchBookings } = useQuery<BookingWithDetails[]>({
    queryKey: ["bookings"],
    queryFn: async () => {
      const res = await getBookings();
      if ("error" in res && res.error) {
        throw new Error(res.error.message);
      }
      const data = res.data || [];

      return data.map((b) => ({
        id: b.id,
        guestId: b.guestId,
        roomId: b.roomId,
        profileId: b.profileId,
        checkInDate: b.checkInDate,
        checkOutDate: b.checkOutDate,
        actualCheckIn: b.actualCheckIn,
        actualCheckOut: b.actualCheckOut,
        status: b.status,
        source: b.source,
        bookingRef: b.bookingRef,
        totalPrice: b.totalPrice || "0",
        depositAmount: b.depositAmount,
        paymentStatus: b.paymentStatus,
        lateCheckoutFee: b.lateCheckoutFee,
        createdAt: b.createdAt,
        updatedAt: b.updatedAt,
        guests: b.guest
          ? {
              id: b.guest.id,
              firstName: b.guest.firstName,
              lastName: b.guest.lastName,
              email: b.guest.email,
              phone: b.guest.phone,
            }
          : null,
        rooms: b.room
          ? {
              id: b.room.id,
              roomNumber: b.room.roomNumber,
              floor: b.room.floor,
              status: b.room.status,
              room_types: b.room.roomType ? { 
                name: b.room.roomType.name,
                basePrice: b.room.roomType.basePrice 
              } : null,
            }
          : null,
        extraCharges: b.extraCharges
          ? b.extraCharges.map((ec) => ({
              id: ec.id,
              amount: ec.amount,
              description: ec.description,
              chargeType: ec.chargeType,
              createdAt: ec.createdAt,
            }))
          : [],
        paymentRecords: b.paymentRecords
          ? b.paymentRecords.map((pr: any) => ({
              id: pr.id,
              amount: pr.amount,
              paymentType: pr.paymentType,
              referenceId: pr.referenceId,
              createdAt: pr.createdAt,
            }))
          : [],
      })) as BookingWithDetails[];
    },
  });

  // Mutation to confirm a booking
  const confirmMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      const res = await confirmBooking(bookingId);
      if (res.error) throw new Error(res.error.message);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
  });

  // Mutation to reject a booking with a reason
  const rejectMutation = useMutation({
    mutationFn: async ({ bookingId, reason }: { bookingId: string; reason: string }) => {
      const res = await rejectBooking({ bookingId, reason });
      if (res.error) throw new Error(res.error.message);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
  });

  // Mutation to cancel a booking
  const cancelMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      const res = await cancelBooking(bookingId);
      if (res.error) throw new Error(res.error.message);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
  });

  // Mutation to check in a guest
  const checkInMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      const res = await checkInBooking(bookingId);
      if (res.error) throw new Error(res.error.message);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
  });

  // Mutation to check out a guest
  const checkOutMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      const res = await checkOutBooking(bookingId);
      if (res.error) throw new Error(res.error.message);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
  });

  // Mutation to create a walk-in booking
  const walkInMutation = useMutation({
    mutationFn: async (input: {
      guest: {
        firstName: string;
        lastName: string;
        email: string;
        phone: string;
        idCardNumber?: string;
      };
      booking: {
        roomId: string;
        checkOutDate: string;
      };
    }) => {
      const res = await createWalkInBooking(input);
      if (res.error) throw new Error((res.error as { message: string }).message);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
  });

  return {
    bookings: bookings || [],
    isLoadingBookings,
    bookingsError,
    refetchBookings,

    confirmBooking: confirmMutation.mutateAsync,
    isConfirming: confirmMutation.isPending,

    rejectBooking: rejectMutation.mutateAsync,
    isRejecting: rejectMutation.isPending,

    cancelBooking: cancelMutation.mutateAsync,
    isCancelling: cancelMutation.isPending,

    checkInBooking: checkInMutation.mutateAsync,
    isCheckingIn: checkInMutation.isPending,

    checkOutBooking: checkOutMutation.mutateAsync,
    isCheckingOut: checkOutMutation.isPending,

    createWalkInBooking: walkInMutation.mutateAsync,
    isCreatingWalkIn: walkInMutation.isPending,
  };
}
