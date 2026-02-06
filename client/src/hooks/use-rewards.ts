import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertRoleReward } from "@shared/routes";

export function useRoleRewards() {
  return useQuery({
    queryKey: [api.rewards.list.path],
    queryFn: async () => {
      const res = await fetch(api.rewards.list.path);
      if (!res.ok) throw new Error("Failed to fetch rewards");
      return api.rewards.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateRoleReward() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Omit<InsertRoleReward, "id">) => {
      const res = await fetch(api.rewards.create.path, {
        method: api.rewards.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to create reward");
      }
      return api.rewards.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.rewards.list.path] });
    },
  });
}

export function useDeleteRoleReward() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.rewards.delete.path, { id });
      const res = await fetch(url, { method: api.rewards.delete.method });
      if (!res.ok) throw new Error("Failed to delete reward");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.rewards.list.path] });
    },
  });
}
