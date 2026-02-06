import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import GeneralSettings from "@/pages/GeneralSettings";
import PanelEditor from "@/pages/PanelEditor";
import Leaderboard from "@/pages/Leaderboard";
import RoleRewards from "@/pages/RoleRewards";

function Router() {
  return (
    <Switch>
      <Route path="/" component={GeneralSettings} />
      <Route path="/panels" component={PanelEditor} />
      <Route path="/leaderboard" component={Leaderboard} />
      <Route path="/rewards" component={RoleRewards} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
