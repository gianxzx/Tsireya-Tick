import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertPanelSettings } from "@shared/routes";

export function usePanelSettings(type: "main" | "inside") {
  return useQuery({
    queryKey: [api.panels.get.path, type],
    queryFn: async () => {
      const url = buildUrl(api.panels.get.path, { type });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch panel settings");
      return api.panels.get.responses[200].parse(await res.json());
    },
  });
}

export function useUpdatePanelSettings(type: "main" | "inside") {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<InsertPanelSettings>) => {
      const url = buildUrl(api.panels.update.path, { type });
      const res = await fetch(url, {
        method: api.panels.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to update panel settings");
      }
      return api.panels.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.panels.get.path, type] });
    },
  });
}

export function useDeployPanel(type: "main" | "inside") {
  return useMutation({
    mutationFn: async () => {
      const url = buildUrl(api.panels.deploy.path, { type });
      const res = await fetch(url, {
        method: api.panels.deploy.method,
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to deploy panel");
      }
      return api.panels.deploy.responses[200].parse(await res.json());
    },
  });
}
