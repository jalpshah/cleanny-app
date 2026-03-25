import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Book from "@/pages/Book";
import Dashboard from "@/pages/Dashboard";
import Account from "@/pages/Account";
import Login from "@/pages/Login";
import Admin from "@/pages/Admin";
import CleanerPortal from "@/pages/CleanerPortal";
import Payment from "@/pages/Payment";
import { PwaInstallBanner } from "@/components/PwaInstallBanner";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/book" component={Book} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/payment" component={Payment} />
      <Route path="/admin" component={Admin} />
      <Route path="/cleaner-portal" component={CleanerPortal} />
      <Route path="/account" component={Account} />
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
        <PwaInstallBanner />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
