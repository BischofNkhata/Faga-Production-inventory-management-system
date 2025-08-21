import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "./components/ui/card";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "./components/ui/tabs";
import { Badge } from "./components/ui/badge";
import farmLogo from "figma:asset/1b2ab3e87cba04cd64914fe8c152f65529b1cdca.png";
import { LandingPage } from "./components/LandingPage";
import { FarmWorkerModule } from "./components/FarmWorkerModule";
import { SalesModule } from "./components/SalesModule";
import { ManagerModule } from "./components/ManagerModule";
import { authHelpers, farmAPI } from "./utils/supabase/client";
import {
  Users,
  Clipboard,
  BarChart3,
  Egg,
  Clock,
  Package,
  LogIn,
  UserPlus,
  Database,
  AlertCircle,
} from "lucide-react";

export default function App() {
  const [currentUser, setCurrentUser] = useState("");
  const [userSession, setUserSession] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [showLanding, setShowLanding] = useState(true);
  const [authMode, setAuthMode] = useState("signin"); // 'signin' or 'signup'
  const [authForm, setAuthForm] = useState({
    email: "",
    password: "",
    name: "",
    role: "",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [initializingDemo, setInitializingDemo] =
    useState(false);

  useEffect(() => {
    // Check for existing session on mount
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      const {
        data: { session },
      } = await authHelpers.getSession();
      if (session) {
        setUserSession(session);
        setCurrentUser(
          session.user.user_metadata.role || "farm-worker",
        );
        setShowLanding(false);
        setShowAuth(false);
      }
    } catch (error) {
      console.error("Session check error:", error);
      setError("Failed to check session");
    } finally {
      setLoading(false);
    }
  };

  const handleGetStarted = () => {
    setShowLanding(false);
    setShowAuth(true);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Helper to detect default demo emails
    const isDemoEmail = (email: string) => [
      "worker@fagafarm.com",
      "sales@fagafarm.com",
      "manager@fagafarm.com",
    ].includes(email.trim().toLowerCase());

    try {
      if (authMode === "signup") {
        if (
          !authForm.name ||
          !authForm.role ||
          !authForm.email ||
          !authForm.password
        ) {
          throw new Error("All fields are required for signup");
        }

        await authHelpers.signUp(
          authForm.email,
          authForm.password,
          authForm.name,
          authForm.role,
        );
        // After signup, sign in
        const { data, error } = await authHelpers.signIn(
          authForm.email,
          authForm.password,
        );
        if (error) throw error;

        setUserSession(data.session);
        setCurrentUser(authForm.role);
      } else {
        if (!authForm.email || !authForm.password) {
          throw new Error("Email and password are required");
        }

        let { data, error } = await authHelpers.signIn(
          authForm.email,
          authForm.password,
        );

        // If invalid credentials for a known demo email, try to initialize demo data then retry once
        const message = (error as any)?.message || "";
        if (
          error &&
          isDemoEmail(authForm.email) &&
          /invalid login credentials|user not found|invalid credentials|email not confirmed/i.test(
            message,
          )
        ) {
          try {
            setError(
              "Setting up demo accounts... please wait a moment and we will retry your sign in.",
            );
            await handleInitializeDemoData();
            // Retry sign in once after seeding
            const retry = await authHelpers.signIn(
              authForm.email,
              authForm.password,
            );
            data = retry.data;
            error = retry.error as any;
          } catch (seedErr) {
            console.error("Demo seeding failed:", seedErr);
          }
        }

        if (error) throw error;

        setUserSession(data.session);
        setCurrentUser(
          data.session.user.user_metadata.role || "farm-worker",
        );
      }

      setShowAuth(false);
      setAuthForm({
        email: "",
        password: "",
        name: "",
        role: "",
      });
    } catch (error) {
      console.error("Auth error:", error);
      setError((error as any).message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await authHelpers.signOut();
      setUserSession(null);
      setCurrentUser("");
      setShowAuth(false);
      setShowLanding(true);
      setError("");
    } catch (error) {
      console.error("Sign out error:", error);
      setError("Failed to sign out");
    }
  };

  const handleInitializeDemoData = async () => {
    try {
      setInitializingDemo(true);
      setError("");
      const result = await farmAPI.initDemoData();

      // Clear any existing error and show success message
      setError("");
      alert(
        "Demo data initialized successfully! You can now use the demo accounts to sign in.",
      );

      console.log("Demo initialization result:", result);
    } catch (error) {
      console.error("Demo initialization error:", error);
      setError(
        "Failed to initialize demo data. Please try again.",
      );
    } finally {
      setInitializingDemo(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show landing page first
  if (showLanding && !userSession) {
    return <LandingPage onGetStarted={handleGetStarted} />;
  }

  const userRoles = [
    {
      id: "farm-worker",
      name: "Farm Worker",
      icon: Users,
      color: "bg-green-500",
    },
    {
      id: "sales",
      name: "Sales Personnel",
      icon: Package,
      color: "bg-blue-500",
    },
    {
      id: "manager",
      name: "Farm Manager",
      icon: BarChart3,
      color: "bg-red-500",
    },
  ];

  // Show authentication if no session
  if (!userSession || showAuth) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header with Logo */}
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-6xl mx-auto px-6 py-4">
            <div className="flex items-center gap-4">
              <img
                src={farmLogo}
                alt="Faga Poultry Farm"
                className="h-16 w-auto"
              />
              <div>
                <h1 className="text-red-600 text-2xl font-bold">
                  FAGA POULTRY FARM
                </h1>
                <p className="text-gray-600">
                  Production Inventory Management System
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Authentication Form */}
        <div className="max-w-md mx-auto px-6 py-12">
          <Card>
            <CardHeader>
              <CardTitle className="text-center flex items-center justify-center gap-2">
                {authMode === "signin" ? (
                  <LogIn className="w-5 h-5" />
                ) : (
                  <UserPlus className="w-5 h-5" />
                )}
                {authMode === "signin"
                  ? "Sign In"
                  : "Create Account"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
                  {error}
                  {error.includes(
                    "Invalid login credentials",
                  ) &&
                    authMode === "signin" && (
                      <div className="mt-2 pt-2 border-t border-red-300">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                          <div className="text-xs">
                            <p className="font-medium">
                              Demo accounts not found!
                            </p>
                            <p className="mt-1">
                              Please initialize the demo data
                              first using the button below, then
                              try signing in again.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                </div>
              )}

              {/* Demo Data Initialization Button - Available on sign-in form */}
              {authMode === "signin" && (
                <div className="mb-4">
                  <Button
                    onClick={handleInitializeDemoData}
                    disabled={initializingDemo}
                    variant="outline"
                    className="w-full border-blue-300 text-blue-700 hover:bg-blue-50"
                  >
                    {initializingDemo ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2" />
                        Initializing Demo Data...
                      </>
                    ) : (
                      <>
                        <Database className="w-4 h-4 mr-2" />
                        Initialize Demo Data & Accounts
                      </>
                    )}
                  </Button>
                </div>
              )}

              <form onSubmit={handleAuth} className="space-y-4">
                {authMode === "signup" && (
                  <>
                    <div>
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        value={authForm.name}
                        onChange={(e) =>
                          setAuthForm((prev) => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                        placeholder="Enter your full name"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="role">Role</Label>
                      <Select
                        value={authForm.role}
                        onValueChange={(value) =>
                          setAuthForm((prev) => ({
                            ...prev,
                            role: value,
                          }))
                        }
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select your role" />
                        </SelectTrigger>
                        <SelectContent>
                          {userRoles.map((role) => (
                            <SelectItem
                              key={role.id}
                              value={role.id}
                            >
                              {role.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={authForm.email}
                    onChange={(e) =>
                      setAuthForm((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    placeholder="Enter your email"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={authForm.password}
                    onChange={(e) =>
                      setAuthForm((prev) => ({
                        ...prev,
                        password: e.target.value,
                      }))
                    }
                    placeholder="Enter your password"
                    required
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full bg-red-600 hover:bg-red-700"
                  disabled={loading}
                >
                  {loading
                    ? "Processing..."
                    : authMode === "signin"
                      ? "Sign In"
                      : "Create Account"}
                </Button>
              </form>

              <div className="mt-4 text-center space-y-2">
                <Button
                  variant="link"
                  onClick={() =>
                    setAuthMode(
                      authMode === "signin"
                        ? "signup"
                        : "signin",
                    )
                  }
                  className="text-red-600"
                >
                  {authMode === "signin"
                    ? "Need an account? Sign up"
                    : "Already have an account? Sign in"}
                </Button>

                {authMode === "signin" && (
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded text-sm">
                    <p className="text-blue-700 mb-2">
                      Try the demo accounts:
                    </p>
                    <div className="space-y-1 text-left">
                      <p>
                        <strong>Farm Worker:</strong>{" "}
                        worker@fagafarm.com / FarmWorker123!
                      </p>
                      <p>
                        <strong>Sales:</strong>{" "}
                        sales@fagafarm.com / SalesPerson123!
                      </p>
                      <p>
                        <strong>Manager:</strong>{" "}
                        manager@fagafarm.com / Manager123!
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <Button
                    variant="link"
                    onClick={() => setShowLanding(true)}
                    className="text-gray-600"
                  >
                    ← Back to Home
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Show role selection if user hasn't selected a role yet
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header with Logo */}
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-6xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <img
                  src={farmLogo}
                  alt="Faga Poultry Farm"
                  className="h-16 w-auto"
                />
                <div>
                  <h1 className="text-red-600 text-2xl font-bold">
                    FAGA POULTRY FARM
                  </h1>
                  <p className="text-gray-600">
                    Production Inventory Management System
                  </p>
                </div>
              </div>
              <Button variant="outline" onClick={handleSignOut}>
                Sign Out
              </Button>
            </div>
          </div>
        </div>

        {/* Role Selection */}
        <div className="max-w-4xl mx-auto px-6 py-12">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Welcome, {userSession.user.user_metadata.name}
            </h2>
            <p className="text-gray-600">
              Select your module to access the farm management
              system
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {userRoles.map((role) => (
              <Card
                key={role.id}
                className="hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => setCurrentUser(role.id)}
              >
                <CardHeader className="text-center pb-4">
                  <div
                    className={`w-16 h-16 ${role.color} rounded-full flex items-center justify-center mx-auto mb-4`}
                  >
                    <role.icon className="w-8 h-8 text-white" />
                  </div>
                  <CardTitle className="text-xl">
                    {role.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm text-gray-600">
                    {role.id === "farm-worker" && (
                      <>
                        <p>• Egg collection & incubation</p>
                        <p>• Batch tracking & movement</p>
                        <p>• Daily mortality recording</p>
                        <p>• Meat processing</p>
                      </>
                    )}
                    {role.id === "sales" && (
                      <>
                        <p>• Customer management</p>
                        <p>• Live inventory access</p>
                        <p>• Order processing</p>
                        <p>• Sales analytics</p>
                      </>
                    )}
                    {role.id === "manager" && (
                      <>
                        <p>• Production oversight</p>
                        <p>• Performance analytics</p>
                        <p>• Capacity planning</p>
                        <p>• Transaction approvals</p>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const renderModule = () => {
    switch (currentUser) {
      case "farm-worker":
        return <FarmWorkerModule />;
      case "sales":
        return <SalesModule />;
      case "manager":
        return <ManagerModule />;
      default:
        return null;
    }
  };

  const currentRole = userRoles.find(
    (role) => role.id === currentUser,
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <img
                src={farmLogo}
                alt="Faga Poultry Farm"
                className="h-12 w-auto"
              />
              <div>
                <h1 className="text-red-600 text-xl font-bold">
                  FAGA POULTRY FARM
                </h1>
                <p className="text-gray-600 text-sm">
                  Production Management System
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right text-sm">
                <p className="font-medium">
                  {userSession.user.user_metadata.name}
                </p>
                <p className="text-gray-600">
                  {userSession.user.email}
                </p>
              </div>
              <Badge
                variant="secondary"
                className="flex items-center gap-2"
              >
                {currentRole && (
                  <currentRole.icon className="w-4 h-4" />
                )}
                {currentRole?.name}
              </Badge>
              <Button
                variant="outline"
                onClick={() => setCurrentUser("")}
              >
                Switch Module
              </Button>
              <Button variant="outline" onClick={handleSignOut}>
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Module Content */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        {renderModule()}
      </div>
    </div>
  );
}