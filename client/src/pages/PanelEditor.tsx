import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { usePanelSettings, useUpdatePanelSettings, useDeployPanel } from "@/hooks/use-panels";
import { DiscordEmbed } from "@/components/DiscordEmbed";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TagInput } from "@/components/TagInput";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Rocket, Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertPanelSettingsSchema, type InsertPanelSettings } from "@shared/schema";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { z } from "zod";

export default function PanelEditor() {
  const [activeTab, setActiveTab] = useState<"main" | "inside">("main");
  const { data: mainPanel, isLoading: isMainLoading } = usePanelSettings("main");
  const { data: insidePanel, isLoading: isInsideLoading } = usePanelSettings("inside");
  
  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Panel Editor</h1>
        <p className="text-[#949BA4] mt-1">Customize the embed appearance and behavior for ticket panels.</p>
      </div>

      <Tabs defaultValue="main" value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="space-y-6">
        <TabsList className="bg-[#1E1F22] border-b border-[#1E1F22] w-full justify-start rounded-lg p-1 h-auto">
          <TabsTrigger 
            value="main"
            className="px-6 py-2 rounded-md data-[state=active]:bg-[#3F4147] data-[state=active]:text-white text-[#949BA4]"
          >
            Main Panel
          </TabsTrigger>
          <TabsTrigger 
            value="inside"
            className="px-6 py-2 rounded-md data-[state=active]:bg-[#3F4147] data-[state=active]:text-white text-[#949BA4]"
          >
            Inside Ticket
          </TabsTrigger>
        </TabsList>

        <TabsContent value="main" className="mt-0">
          {isMainLoading ? (
            <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>
          ) : (
            <EditorForm type="main" initialData={mainPanel} />
          )}
        </TabsContent>

        <TabsContent value="inside" className="mt-0">
          {isInsideLoading ? (
            <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>
          ) : (
            <EditorForm type="inside" initialData={insidePanel} />
          )}
        </TabsContent>
      </Tabs>
    </Layout>
  );
}

function EditorForm({ type, initialData }: { type: "main" | "inside", initialData?: any }) {
  const { toast } = useToast();
  const updatePanel = useUpdatePanelSettings(type);
  const deployPanel = useDeployPanel(type);

  const form = useForm<InsertPanelSettings>({
    resolver: zodResolver(insertPanelSettingsSchema.partial()),
    defaultValues: initialData || {},
  });

  // Watch values for live preview
  const values = form.watch();

  const onSubmit = (data: InsertPanelSettings) => {
    updatePanel.mutate(data, {
      onSuccess: () => toast({ title: "Saved", description: "Panel settings updated." }),
      onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
    });
  };

  const handleDeploy = () => {
    deployPanel.mutate(undefined, {
      onSuccess: () => toast({ title: "Deployed", description: "Panel sent to Discord channel." }),
      onError: (err) => toast({ title: "Deploy Failed", description: err.message, variant: "destructive" }),
    });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
      {/* Form Side */}
      <div className="bg-[#2B2D31] p-6 rounded-lg border border-[#1E1F22] space-y-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Configuration</h2>
          <div className="flex gap-2">
            {type === "main" && (
              <Button 
                variant="outline"
                className="border-[#5865F2] text-[#5865F2] hover:bg-[#5865F2]/10"
                onClick={handleDeploy}
                disabled={deployPanel.isPending}
              >
                {deployPanel.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Rocket className="w-4 h-4 mr-2" />}
                Deploy
              </Button>
            )}
            <Button 
              onClick={form.handleSubmit(onSubmit)} 
              disabled={updatePanel.isPending || !form.formState.isDirty}
              className="bg-[#23A559] hover:bg-[#23A559]/80"
            >
              {updatePanel.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Save
            </Button>
          </div>
        </div>

        <Form {...form}>
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Embed Title</FormLabel>
                  <FormControl><Input {...field} value={field.value || ""} className="bg-[#1E1F22] border-none" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl><Textarea {...field} value={field.value || ""} className="bg-[#1E1F22] border-none min-h-[100px]" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="color"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Embed Color</FormLabel>
                    <div className="flex gap-2">
                      <Input type="color" {...field} value={field.value || "#5865F2"} className="w-12 h-10 p-1 bg-[#1E1F22] border-none cursor-pointer" />
                      <Input {...field} value={field.value || "#5865F2"} className="bg-[#1E1F22] border-none flex-1" />
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {type === "main" && (
                 <FormField
                 control={form.control}
                 name="channelId"
                 render={({ field }) => (
                   <FormItem>
                     <FormLabel>Channel ID</FormLabel>
                     <FormControl><Input {...field} value={field.value || ""} className="bg-[#1E1F22] border-none" placeholder="Deploy where?" /></FormControl>
                     <FormMessage />
                   </FormItem>
                 )}
               />
              )}
            </div>

            <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Image URL</FormLabel>
                  <FormControl><Input {...field} value={field.value || ""} className="bg-[#1E1F22] border-none" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="thumbnailUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Thumbnail URL</FormLabel>
                  <FormControl><Input {...field} value={field.value || ""} className="bg-[#1E1F22] border-none" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="footerText"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Footer Text</FormLabel>
                    <FormControl><Input {...field} value={field.value || ""} className="bg-[#1E1F22] border-none" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="footerIconUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Footer Icon URL</FormLabel>
                    <FormControl><Input {...field} value={field.value || ""} className="bg-[#1E1F22] border-none" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {type === "main" && (
              <div className="pt-4 border-t border-[#1E1F22] space-y-4">
                <h3 className="text-sm font-semibold uppercase text-[#949BA4]">Button Settings</h3>
                <div className="grid grid-cols-2 gap-4">
                   <FormField
                    control={form.control}
                    name="buttonLabel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Label</FormLabel>
                        <FormControl><Input {...field} value={field.value || ""} className="bg-[#1E1F22] border-none" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                   <FormField
                    control={form.control}
                    name="buttonEmoji"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Emoji</FormLabel>
                        <FormControl><Input {...field} value={field.value || ""} className="bg-[#1E1F22] border-none" placeholder="🎟️" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="buttonStyle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Style</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value || "Primary"}>
                        <FormControl>
                          <SelectTrigger className="bg-[#1E1F22] border-none">
                            <SelectValue placeholder="Select style" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-[#2B2D31] border-[#1E1F22] text-[#DBDEE1]">
                          <SelectItem value="Primary">Primary (Blurple)</SelectItem>
                          <SelectItem value="Secondary">Secondary (Grey)</SelectItem>
                          <SelectItem value="Success">Success (Green)</SelectItem>
                          <SelectItem value="Danger">Danger (Red)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            {type === "inside" && (
              <div className="pt-4 border-t border-[#1E1F22] space-y-4">
                <h3 className="text-sm font-semibold uppercase text-[#949BA4]">Mentions</h3>
                 <FormField
                  control={form.control}
                  name="mentionRoleIds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Roles to Mention</FormLabel>
                      <FormControl>
                        <TagInput 
                          value={field.value || []} 
                          onChange={field.onChange} 
                          placeholder="Role IDs" 
                        />
                      </FormControl>
                      <FormDescription>These roles will be pinged when a ticket opens.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}
          </div>
        </Form>
      </div>

      {/* Preview Side */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-[#DBDEE1]">Live Preview</h2>
        <div className="bg-[#313338] p-8 rounded-lg border border-[#1E1F22] min-h-[400px]">
          <div className="flex gap-4 mb-4">
            <div className="w-10 h-10 rounded-full bg-[#5865F2] shrink-0" />
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-white font-medium hover:underline cursor-pointer">Ticket Bot</span>
                <span className="bg-[#5865F2] text-white text-[10px] px-1 rounded-[3px] uppercase font-bold h-4 flex items-center">Bot</span>
                <span className="text-[#949BA4] text-xs">Today at 12:00 PM</span>
              </div>
              
              <div className="mt-1">
                <DiscordEmbed 
                  title={values.title}
                  description={values.description}
                  color={values.color}
                  imageUrl={values.imageUrl}
                  thumbnailUrl={values.thumbnailUrl}
                  footerText={values.footerText}
                  footerIcon={values.footerIconUrl}
                />
                
                {/* Button Preview */}
                {type === "main" && (
                  <div className="mt-2">
                    <button 
                      className={`
                        flex items-center gap-2 px-4 py-2 rounded-[3px] text-white text-sm font-medium transition-colors
                        ${values.buttonStyle === 'Primary' ? 'bg-[#5865F2] hover:bg-[#4752C4]' : ''}
                        ${values.buttonStyle === 'Secondary' ? 'bg-[#4E5058] hover:bg-[#6D6F78]' : ''}
                        ${values.buttonStyle === 'Success' ? 'bg-[#23A559] hover:bg-[#1A7F42]' : ''}
                        ${values.buttonStyle === 'Danger' ? 'bg-[#DA373C] hover:bg-[#A1282C]' : ''}
                        ${!values.buttonStyle ? 'bg-[#5865F2]' : ''}
                      `}
                    >
                      {values.buttonEmoji && <span>{values.buttonEmoji}</span>}
                      {values.buttonLabel || "Create Ticket"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        <p className="text-center text-xs text-[#949BA4]">Preview is an approximation. Actual render may vary slightly.</p>
      </div>
    </div>
  );
}
