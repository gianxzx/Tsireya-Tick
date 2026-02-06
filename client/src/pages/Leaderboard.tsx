import { Layout } from "@/components/Layout";
import { useUserStats, useUpdateUserStats, useDeleteUserStats } from "@/hooks/use-stats";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Trash2, Edit2, Search } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function Leaderboard() {
  const [sort, setSort] = useState<"points" | "ticketsCreated" | "ticketsHandled">("points");
  const { data: stats, isLoading } = useUserStats(sort);
  const deleteStats = useDeleteUserStats();
  const { toast } = useToast();
  const [search, setSearch] = useState("");

  const filteredStats = stats?.filter(s => 
    s.username?.toLowerCase().includes(search.toLowerCase()) || 
    s.userId.includes(search)
  );

  const handleDelete = (userId: string) => {
    if (confirm("Are you sure you want to delete this user from the leaderboard?")) {
      deleteStats.mutate(userId, {
        onSuccess: () => toast({ title: "User Deleted" }),
        onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
      });
    }
  };

  return (
    <Layout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Leaderboard</h1>
          <p className="text-[#949BA4] mt-1">Manage user points and statistics.</p>
        </div>
        <div className="flex gap-2">
          <Input 
            placeholder="Search user..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-[#1E1F22] border-none min-w-[200px]"
          />
          <EditUserDialog />
        </div>
      </div>

      <div className="bg-[#2B2D31] rounded-lg border border-[#1E1F22] overflow-hidden">
        <div className="p-4 border-b border-[#1E1F22] flex gap-4">
          <Button 
            variant="ghost" 
            onClick={() => setSort("points")}
            className={sort === "points" ? "text-white bg-[#3F4147]" : "text-[#949BA4]"}
          >
            Points
          </Button>
          <Button 
            variant="ghost" 
            onClick={() => setSort("ticketsCreated")}
            className={sort === "ticketsCreated" ? "text-white bg-[#3F4147]" : "text-[#949BA4]"}
          >
            Tickets Created
          </Button>
          <Button 
            variant="ghost" 
            onClick={() => setSort("ticketsHandled")}
            className={sort === "ticketsHandled" ? "text-white bg-[#3F4147]" : "text-[#949BA4]"}
          >
            Tickets Handled
          </Button>
        </div>

        {isLoading ? (
          <div className="p-12 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-[#1E1F22] hover:bg-transparent">
                <TableHead className="text-[#949BA4]">Rank</TableHead>
                <TableHead className="text-[#949BA4]">User</TableHead>
                <TableHead className="text-[#949BA4] text-right">Points</TableHead>
                <TableHead className="text-[#949BA4] text-right">Created</TableHead>
                <TableHead className="text-[#949BA4] text-right">Handled</TableHead>
                <TableHead className="text-[#949BA4] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStats?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-[#949BA4] py-8">No users found.</TableCell>
                </TableRow>
              )}
              {filteredStats?.map((user, idx) => (
                <TableRow key={user.userId} className="border-[#1E1F22] hover:bg-[#32343a]">
                  <TableCell className="font-medium text-[#DBDEE1]">#{idx + 1}</TableCell>
                  <TableCell className="text-white">
                    <div className="flex flex-col">
                      <span>{user.username || "Unknown"}</span>
                      <span className="text-xs text-[#949BA4] font-mono">{user.userId}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-[#F0B232]">{user.points}</TableCell>
                  <TableCell className="text-right text-[#DBDEE1]">{user.ticketsCreated}</TableCell>
                  <TableCell className="text-right text-[#DBDEE1]">{user.ticketsHandled}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <EditUserDialog userId={user.userId} existingPoints={user.points || 0} />
                      <Button size="icon" variant="ghost" className="hover:text-red-400" onClick={() => handleDelete(user.userId)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </Layout>
  );
}

function EditUserDialog({ userId, existingPoints }: { userId?: string, existingPoints?: number }) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState(userId || "");
  const [points, setPoints] = useState(existingPoints?.toString() || "0");
  const [operation, setOperation] = useState<"add" | "set" | "remove">("add");
  const updateStats = useUpdateUserStats();
  const { toast } = useToast();

  const isEdit = !!userId;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateStats.mutate({
      userId: id,
      points: parseInt(points),
      operation
    }, {
      onSuccess: () => {
        toast({ title: "Success", description: "User stats updated." });
        setOpen(false);
        if (!isEdit) { // Reset add form
          setId("");
          setPoints("0");
        }
      },
      onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {isEdit ? (
           <Button size="icon" variant="ghost" className="hover:text-blue-400">
             <Edit2 className="w-4 h-4" />
           </Button>
        ) : (
          <Button className="bg-[#5865F2] hover:bg-[#4752C4]">
            <Plus className="w-4 h-4 mr-2" />
            Adjust Points
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="bg-[#313338] border-[#1E1F22] text-[#DBDEE1]">
        <DialogHeader>
          <DialogTitle className="text-white">{isEdit ? "Edit Points" : "Adjust User Points"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">User ID</label>
            <Input 
              value={id} 
              onChange={e => setId(e.target.value)} 
              disabled={isEdit}
              className="bg-[#1E1F22] border-none"
              placeholder="123456789"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Operation</label>
              <Select value={operation} onValueChange={(v: any) => setOperation(v)}>
                <SelectTrigger className="bg-[#1E1F22] border-none">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#2B2D31] border-[#1E1F22] text-[#DBDEE1]">
                  <SelectItem value="add">Add Points (+)</SelectItem>
                  <SelectItem value="remove">Remove Points (-)</SelectItem>
                  <SelectItem value="set">Set Exact (=)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
               <label className="text-sm font-medium">Amount</label>
               <Input 
                 type="number"
                 value={points}
                 onChange={e => setPoints(e.target.value)}
                 className="bg-[#1E1F22] border-none"
                 required
                 min="0"
               />
            </div>
          </div>
          
          <Button 
            type="submit" 
            className="w-full bg-[#5865F2] hover:bg-[#4752C4]"
            disabled={updateStats.isPending}
          >
            {updateStats.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Confirm Adjustment
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
