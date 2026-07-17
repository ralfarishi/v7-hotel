import { useQuery } from "@tanstack/react-query";
import { getAvailableRoomTypes } from "@/actions/rooms";

/**
 * Custom React Query hook to check availability of room types for a given date range.
 * Only fetches when both check-in and check-out dates are provided.
 */
export function useAvailability(
  checkIn: string | Date | null | undefined,
  checkOut: string | Date | null | undefined
) {
  return useQuery({
    queryKey: ["availability", checkIn, checkOut],
    queryFn: async () => {
      if (!checkIn || !checkOut) return [];
      const res = await getAvailableRoomTypes(checkIn, checkOut);
      if ("error" in res) {
        throw new Error(res.error.message);
      }
      return res.data;
    },
    enabled: !!checkIn && !!checkOut && new Date(checkIn) < new Date(checkOut),
    staleTime: 30 * 1000, // 30 seconds stale time
  });
}
