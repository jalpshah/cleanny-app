import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Sparkles, Menu, X, User as UserIcon, LogOut, LayoutDashboard } from "lucide-react";
import { useState, useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [location] = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled ? "glass py-3" : "bg-transparent py-5"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white shadow-lg shadow-primary/20 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="font-display font-bold text-2xl tracking-tight text-foreground">
              Cleanny
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            <Link 
              href="/" 
              className={`text-sm font-medium transition-colors hover:text-primary ${location === '/' ? 'text-primary' : 'text-muted-foreground'}`}
            >
              Home
            </Link>
            <Link 
              href="/#services" 
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              Services
            </Link>
            <Link 
              href="/#reviews" 
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              Reviews
            </Link>
            
            <div className="h-6 w-px bg-border mx-2"></div>
            
            {isAuthenticated ? (
              <div className="flex items-center gap-4">
                <Button variant="ghost" asChild className="font-medium">
                  <Link href="/dashboard">Dashboard</Link>
                </Button>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                      <Avatar className="h-10 w-10 border-2 border-primary/10">
                        <AvatarImage src={user?.profileImageUrl || undefined} alt={user?.firstName || "User"} />
                        <AvatarFallback className="bg-primary/5 text-primary">
                          {user?.firstName?.[0] || <UserIcon className="w-4 h-4" />}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56" align="end" forceMount>
                    <div className="flex flex-col space-y-1 p-2">
                      <p className="text-sm font-medium leading-none">{user?.firstName} {user?.lastName}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard" className="cursor-pointer flex items-center">
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        <span>Dashboard</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => logout()} className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive">
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Button asChild className="rounded-xl shadow-lg shadow-primary/25 hover-elevate active-elevate-2">
                  <Link href="/book">Book Now</Link>
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <Button variant="ghost" onClick={handleLogin} className="font-medium">
                  Log in
                </Button>
                <Button asChild className="rounded-xl shadow-lg shadow-primary/25 hover-elevate active-elevate-2">
                  <Link href="/book">Book a cleaner</Link>
                </Button>
              </div>
            )}
          </nav>

          {/* Mobile Menu Toggle */}
          <div className="md:hidden flex items-center gap-4">
            <Button asChild size="sm" className="rounded-lg shadow-md">
              <Link href="/book">Book</Link>
            </Button>
            <button 
              className="p-2 text-foreground"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileMenuOpen && (
        <div className="md:hidden glass absolute top-full left-0 right-0 border-t border-border p-4 flex flex-col gap-4 shadow-xl animate-in slide-in-from-top-2">
          <Link href="/" className="px-4 py-2 hover:bg-muted rounded-lg font-medium" onClick={() => setMobileMenuOpen(false)}>Home</Link>
          
          {isAuthenticated ? (
            <>
              <Link href="/dashboard" className="px-4 py-2 hover:bg-muted rounded-lg font-medium" onClick={() => setMobileMenuOpen(false)}>Dashboard</Link>
              <div className="h-px bg-border my-2"></div>
              <div className="px-4 py-2 text-sm text-muted-foreground">Signed in as {user?.firstName}</div>
              <Button variant="outline" onClick={() => { logout(); setMobileMenuOpen(false); }} className="w-full justify-start text-destructive border-destructive/20 hover:bg-destructive/10">
                <LogOut className="mr-2 h-4 w-4" /> Log out
              </Button>
            </>
          ) : (
            <>
              <div className="h-px bg-border my-2"></div>
              <Button variant="outline" onClick={() => { handleLogin(); setMobileMenuOpen(false); }} className="w-full">
                Log in
              </Button>
            </>
          )}
        </div>
      )}
    </header>
  );
}
