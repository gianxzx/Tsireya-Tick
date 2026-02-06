import { useBotConfig, useUpdateBotConfig } from "@/hooks/use-config";
import { Layout } from "@/components/Layout";
import { TagInput } from "@/components/TagInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Loader2, Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertBotConfigSchema, type InsertBotConfig } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { z } from "zod";

export default function GeneralSettings() {
  const { data: config, isLoading } = useBotConfig();
  const updateConfig = useUpdateBotConfig();
  const { toast } = useToast();

  const form = useForm<InsertBotConfig>({
    resolver: zodResolver(insertBotConfigSchema.partial()),
    defaultValues: {
      prefix: ",",
      deleteAfterMinutes: 0,
      transcriptsEnabled: true,
      ticketCategoryId: "",
      transcriptChannelId: "",
      chefRoleIds: [],
      helperRoleIds: [],
      adminRoleIds: [],
    },
  });

  useEffect(() => {
    if (config) {
      form.reset({
        ...config,
        ticketCategoryId: config.ticketCategoryId || "",
        transcriptChannelId: config.transcriptChannelId || "",
        chefRoleIds: config.chefRoleIds || [],
        helperRoleIds: config.helperRoleIds || [],
        adminRoleIds: config.adminRoleIds || [],
      });
    }
  }, [config, form]);

  const onSubmit = (data: InsertBotConfig) => {
    updateConfig.mutate(data, {
      onSuccess: () => {
        toast({
          title: "Configuration Saved",
          description: "Bot settings have been updated successfully.",
        });
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      }
    });
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-full pt-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">General Settings</h1>
          <p className="text-[#949BA4] mt-1">Configure core bot behavior and permissions.</p>
        </div>
        <Button 
          onClick={form.handleSubmit(onSubmit)} 
          disabled={updateConfig.isPending || !form.formState.isDirty}
          className="bg-[#23A559] hover:bg-[#23A559]/80 text-white font-semibold shadow-md"
        >
          {updateConfig.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Save Changes
        </Button>
      </div>

      <Form {...form}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Core Configuration Card */}
          <div className="bg-[#2B2D31] p-6 rounded-lg shadow-sm border border-[#1E1F22] space-y-6">
            <h2 className="text-xl font-semibold mb-4 border-b border-[#1E1F22] pb-4">Core Config</h2>
            
            <FormField
              control={form.control}
              name="prefix"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bot Prefix</FormLabel>
                  <FormControl>
                    <Input {...field} className="bg-[#1E1F22] border-none" placeholder="," />
                  </FormControl>
                  <FormDescription>Symbol used to trigger text commands.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="ticketCategoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category ID</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} className="bg-[#1E1F22] border-none" placeholder="123456789" />
                    </FormControl>
                    <FormDescription>ID where tickets are created.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="transcriptChannelId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Log Channel ID</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} className="bg-[#1E1F22] border-none" placeholder="123456789" />
                    </FormControl>
                    <FormDescription>Where transcripts are sent.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="deleteAfterMinutes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Auto-Delete Timer (Minutes)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      {...field} 
                      onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                      className="bg-[#1E1F22] border-none" 
                    />
                  </FormControl>
                  <FormDescription>Time before closed tickets are deleted (0 to disable).</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="transcriptsEnabled"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg bg-[#1E1F22] p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Enable Transcripts</FormLabel>
                    <FormDescription>
                      Save ticket history when closing.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          {/* Role Management Card */}
          <div className="bg-[#2B2D31] p-6 rounded-lg shadow-sm border border-[#1E1F22] space-y-6">
            <h2 className="text-xl font-semibold mb-4 border-b border-[#1E1F22] pb-4">Role Permissions</h2>
            
            <FormField
              control={form.control}
              name="chefRoleIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Chef Roles</FormLabel>
                  <FormControl>
                    <TagInput 
                      value={field.value || []} 
                      onChange={field.onChange} 
                      placeholder="Type Role ID & Enter" 
                    />
                  </FormControl>
                  <FormDescription>Users who can claim and cook orders.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="helperRoleIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Helper Roles</FormLabel>
                  <FormControl>
                    <TagInput 
                      value={field.value || []} 
                      onChange={field.onChange} 
                      placeholder="Type Role ID & Enter" 
                    />
                  </FormControl>
                  <FormDescription>Support staff who can view tickets.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="adminRoleIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Admin Roles</FormLabel>
                  <FormControl>
                    <TagInput 
                      value={field.value || []} 
                      onChange={field.onChange} 
                      placeholder="Type Role ID & Enter" 
                    />
                  </FormControl>
                  <FormDescription>Full access to config commands.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>
      </Form>
    </Layout>
  );
}
