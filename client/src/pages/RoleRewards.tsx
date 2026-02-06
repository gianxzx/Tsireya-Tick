import { Layout } from "@/components/Layout";
import { useRoleRewards, useCreateRoleReward, useDeleteRoleReward } from "@/hooks/use-rewards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Trash2, Medal } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { InsertRoleReward } from "@shared/schema";

export default function RoleRewards() {
  const { data: rewards, isLoading } = useRoleRewards();
  const deleteReward = useDeleteRoleReward();
  const { toast } = useToast();

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Role Rewards</h1>
        <p className="text-[#949BA4] mt-1">Automatically assign roles when users reach point milestones.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* List Column */}
        <div className="lg:col-span-2 space-y-4">
          {isLoading ? (
            <div className="flex justify-center p-8"><Loader2 className="animate-spin text-primary" /></div>
          ) : rewards?.length === 0 ? (
            <div className="text-center p-12 border-2 border-dashed border-[#2B2D31] rounded-lg text-[#949BA4]">
              <Medal className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No rewards configured yet.</p>
            </div>
          ) : (
            rewards?.map((reward) => (
              <div 
                key={reward.id} 
                className="bg-[#2B2D31] p-4 rounded-lg border border-[#1E1F22] flex items-center justify-between group hover:border-[#5865F2]/50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="bg-[#1E1F22] w-12 h-12 rounded-full flex items-center justify-center font-bold text-[#F0B232]">
                    {reward.pointsRequired}
                  </div>
                  <div>
                    <h3 className="font-mono text-sm text-[#949BA4]">Role ID: {reward.roleId}</h3>
                    <p className="text-xs text-[#DBDEE1]">
                      Target: <span className="uppercase font-semibold">{reward.targetType}</span>
                    </p>
                  </div>
                </div>
                <Button 
                  size="icon" 
                  variant="ghost" 
                  className="text-[#949BA4] hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => deleteReward.mutate(reward.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))
          )}
        </div>

        {/* Create Form Column */}
        <div>
          <CreateRewardForm />
        </div>
      </div>
    </Layout>
  );
}

function CreateRewardForm() {
  const createReward = useCreateRoleReward();
  const { toast } = useToast();
  
  const [roleId, setRoleId] = useState("");
  const [points, setPoints] = useState("");
  const [targetType, setTargetType] = useState("both");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createReward.mutate({
      roleId,
      pointsRequired: parseInt(points),
      targetType
    }, {
      onSuccess: () => {
        toast({ title: "Reward Created" });
        setRoleId("");
        setPoints("");
      },
      onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
    });
  };

  return (
    <Card className="bg-[#2B2D31] border-[#1E1F22] sticky top-8">
      <CardHeader>
        <CardTitle className="text-white text-lg">Add New Reward</CardTitle>
        <CardDescription>Configure a new milestone.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-[#DBDEE1]">Role ID</label>
            <Input 
              value={roleId} 
              onChange={e => setRoleId(e.target.value)}
              className="bg-[#1E1F22] border-none"
              placeholder="123456789"
              required
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-[#DBDEE1]">Points Required</label>
            <Input 
              type="number"
              value={points} 
              onChange={e => setPoints(e.target.value)}
              className="bg-[#1E1F22] border-none"
              placeholder="10"
              required
              min="1"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-[#DBDEE1]">Target User</label>
            <Select value={targetType} onValueChange={setTargetType}>
              <SelectTrigger className="bg-[#1E1F22] border-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#2B2D31] border-[#1E1F22] text-[#DBDEE1]">
                <SelectItem value="both">Both (Everyone)</SelectItem>
                <SelectItem value="customer">Customer Only</SelectItem>
                <SelectItem value="chef">Chef Only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button 
            type="submit" 
            className="w-full bg-[#5865F2] hover:bg-[#4752C4] mt-4"
            disabled={createReward.isPending}
          >
            {createReward.isPending ? <Loader2 className="animate-spin w-4 h-4" /> : <Plus className="w-4 h-4 mr-2" />}
            Add Reward
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
