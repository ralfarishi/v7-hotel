"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateHotelSettings } from "@/actions/settings";
import { IntegrationsClient } from "@/components/dashboard/settings/IntegrationsClient";

type HotelSettingRow = {
  key: string;
  value: string;
  description: string | null;
};

interface IntegrationsClientWrapperProps {
  initialSettings: HotelSettingRow[];
}

export function IntegrationsClientWrapper({ initialSettings }: IntegrationsClientWrapperProps) {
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
    <IntegrationsClient
      settings={initialSettings}
      onSave={saveMutation.mutateAsync}
      isSaving={saveMutation.isPending}
    />
  );
}
