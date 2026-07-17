"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateHotelSettings } from "@/actions/settings";
import { BrandingClient } from "@/components/dashboard/settings/BrandingClient";

type HotelSettingRow = {
  key: string;
  value: string;
  description: string | null;
};

interface BrandingClientWrapperProps {
  initialSettings: HotelSettingRow[];
}

export function BrandingClientWrapper({ initialSettings }: BrandingClientWrapperProps) {
  const queryClient = useQueryClient();

  const saveMutation = useMutation({
    mutationFn: async (updatedSettings: Record<string, string>) => {
      const res = await updateHotelSettings(updatedSettings);
      if (res && res.error) {
        throw new Error(res.error.message);
      }
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hotelSettingsRows"] });
      queryClient.invalidateQueries({ queryKey: ["hotelSettings"] });
    },
  });

  return (
    <BrandingClient
      settings={initialSettings}
      onSave={saveMutation.mutateAsync}
      isSaving={saveMutation.isPending}
    />
  );
}
