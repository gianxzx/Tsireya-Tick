import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

export function useUserStats(sort: "points" | "ticketsCreated" | "ticketsHandled" = "points") {
  return useQuery({
    queryKey: [api.stats.list.path, sort],
    queryFn: async () => {
      // Manually construct query string since buildUrl is for path params
      const url = `${api.stats.list.path}?sort=${sort}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch stats");
      return api.stats.list.responses[200].parse(await res.json());
    },
  });
}

export function useUpdateUserStats() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, ...data }: { userId: string, points?: number, operation?: 'add'|'remove'|'set', username?: string }) => {
      const url = buildUrl(api.stats.update.path, { userId });
      const res = await fetch(url, {
        method: api.stats.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to update stats");
      }
      return api.stats.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.stats.list.path] });
    },
  });
}

export function useDeleteUserStats() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const url = buildUrl(api.stats.delete.path, { userId });
      const res = await fetch(url, { method: api.stats.delete.method });
      if (!res.ok) throw new Error("Failed to delete user");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.stats.list.path] });
    },
  });
}
