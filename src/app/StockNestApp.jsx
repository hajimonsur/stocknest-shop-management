import React, {
  useEffect,
  useMemo,
  useState,
  useRef,
  lazy,
  Suspense,
} from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Boxes,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  Download,
  Ellipsis,
  FileBarChart,
  Filter,
  HandCoins,
  Home,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Minus,
  MoreHorizontal,
  Package,
  PackageCheck,
  PackagePlus,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  X,
  Clock3,
  UserRound,
  Pencil,
  Trash2,
  RefreshCw,
  CalendarDays,
  Smartphone,
  Wifi,
  WifiOff,
  CircleHelp,
} from "lucide-react";
import {
  signIn,
  signOut,
  getCurrentUser,
  onAuthChange,
  setInitialPassword,
} from "../lib/auth";
import { supabase } from "../lib/supabase";
import {
  loadBusinessProducts,
  createBusinessProduct,
  updateBusinessProduct,
} from "../lib/productData";
import {
  receiveBusinessPurchase,
  loadBusinessPurchases,
} from "../lib/purchaseData";
import { createBusinessSale, loadBusinessSales } from "../lib/salesData";
import { createBusinessDebt, loadBusinessDebts, recordBusinessDebtPayment } from "../lib/debtData";
import { inviteBusinessMember, loadBusinessTeam, removeBusinessMember } from "../lib/teamData";
import LoginScreen from "../pages/LoginScreen";
import SetPasswordScreen from "../pages/SetPasswordScreen";

// Load the large admin and modal screens only when they are needed.
const PlatformAdminScreen = lazy(() => import("../pages/PlatformAdminScreen"));
const AppModal = lazy(() => import("../components/AppModal"));
const DashboardSalesChart = lazy(() =>
  import("../components/DashboardCharts").then((module) => ({
    default: module.DashboardSalesChart,
  })),
);
const ReportsRevenueChart = lazy(() =>
  import("../components/DashboardCharts").then((module) => ({
    default: module.ReportsRevenueChart,
  })),
);
const ReportsCategoryChart = lazy(() =>
  import("../components/DashboardCharts").then((module) => ({
    default: module.ReportsCategoryChart,
  })),
);
import {
  Badge,
  Button,
  SectionHeading,
  StatCard,
  EmptyState,
  Modal,
  Field,
} from "../components/UI";
import {
  today,
  ago,
  uid,
  money,
  shortDate,
  dateDiff,
  seed,
  NAV,
  readStore,
  csvDownload,
  fmtDateTime,
} from "../utils/appData";

export default function App() {
  const [data, setData] = useState(readStore);
  const [session, setSession] = useState(null);
  const [currentBusinessId, setCurrentBusinessId] = useState(null);
  const [currentBranchId, setCurrentBranchId] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const loadedUserIdRef = useRef(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");
  const [passwordSetupRequired, setPasswordSetupRequired] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [active, setActive] = useState("Dashboard");
  const [role, setRole] = useState("no_access");
  const [currentUser, setCurrentUser] = useState("Team member");
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [modal, setModal] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [expandedPurchaseId, setExpandedPurchaseId] = useState(null);
  const [expandedSaleId, setExpandedSaleId] = useState(null);
  const [salesDateFilter, setSalesDateFilter] = useState("all");
  const [salesStartDate, setSalesStartDate] = useState("");
  const [salesEndDate, setSalesEndDate] = useState("");
  const [salesSearch, setSalesSearch] = useState("");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [notice, setNotice] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [shopName, setShopName] = useState(data.shop.name);
  const [lowStock, setLowStock] = useState(data.shop.lowStock);
  const [expiryDays, setExpiryDays] = useState(data.shop.expiryDays);
  const isFinance = role !== "Staff";
  const isOwner = role === "Owner";

  // Keep the dashboard greeting aligned with the user's local time.
  // Refresh once per minute and when the tab/window becomes active again.
  useEffect(() => {
    const refreshCurrentTime = () => setCurrentTime(new Date());
    const intervalId = window.setInterval(refreshCurrentTime, 60 * 1000);

    window.addEventListener("focus", refreshCurrentTime);
    document.addEventListener("visibilitychange", refreshCurrentTime);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshCurrentTime);
      document.removeEventListener("visibilitychange", refreshCurrentTime);
    };
  }, []);

  const greeting =
    currentTime.getHours() < 12
      ? "Good morning"
      : currentTime.getHours() < 17
        ? "Good afternoon"
        : "Good evening";

  useEffect(() => {
    let mounted = true;
    let requestId = 0;

    const loadUserContext = async (user) => {
      if (!mounted) return;

      if (!user) {
        setCurrentBusinessId(null);
        setCurrentBranchId(null);
        setPasswordSetupRequired(false);
        setCurrentUser("Team member");
        setRole("no_access");
        setShopName("");
        setData(readStore());
        setAuthError("");
        return;
      }

      const metadata = user.user_metadata || {};

      setCurrentUser(
        metadata.full_name ||
          metadata.name ||
          user.email?.split("@")[0] ||
          "Team member",
      );

      // Require invited users to set their initial password.
      if (user.invited_at && !metadata.stocknest_password_set_at) {
        setPasswordSetupRequired(true);
        setRole("no_access");
        setShopName("");
        setAuthError("");
        return;
      }

      setPasswordSetupRequired(false);

      // Verify Platform Admin access.
      const { data: platformAdmin, error: platformAdminError } = await supabase
        .from("platform_admins")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!mounted) return;

      if (platformAdminError) {
        throw platformAdminError;
      }

      if (platformAdmin) {
        setCurrentBusinessId(null);
        setCurrentBranchId(null);
        setRole("platform_admin");
        setShopName("");
        setAuthError("");
        return;
      }

      // Accept invitations belonging to the authenticated user.
      const { error: invitationError } = await supabase.rpc(
        "stocknest_accept_business_invitations",
      );

      if (invitationError) {
        console.warn(
          "Invitation acceptance was not completed:",
          invitationError,
        );
      }

      if (!mounted) return;

      // Load the user's active business membership.
      const { data: membership, error: membershipError } = await supabase
        .from("business_memberships")
        .select("business_id, role, status")
        .eq("user_id", user.id)
        .eq("status", "active")
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (!mounted) return;

      if (membershipError) {
        throw membershipError;
      }

      if (!membership) {
        setCurrentBusinessId(null);
        setCurrentBranchId(null);
        setRole("no_access");
        setShopName("");
        setAuthError(
          "This account has no active StockNest business access. Contact your business owner or StockNest administrator.",
        );
        return;
      }

      const roleMap = {
        owner: "Owner",
        manager: "Trusted manager",
        staff: "Staff",
      };

      const resolvedRole = roleMap[String(membership.role).toLowerCase()];

      if (!resolvedRole) {
        setRole("no_access");
        setShopName("");
        setAuthError("Your business role is not recognised. Contact support.");
        return;
      }

      // Load the business name.
      const { data: business, error: businessError } = await supabase
        .from("businesses")
        .select("name")
        .eq("id", membership.business_id)
        .maybeSingle();

      if (!mounted) return;

      if (businessError) {
        throw businessError;
      }

      setCurrentBusinessId(membership.business_id);
      setRole(resolvedRole);
      setShopName(business?.name || "");

      const storedData = readStore();

      setData({
        ...storedData,
        shop: {
          ...storedData.shop,
          name: business?.name || "",
        },
      });

      setAuthError("");
    };

    const subscription = onAuthChange((event, nextSession) => {
      if (!mounted) return;

      setSession(nextSession);

      // Token refreshes only replace the access token/session object. They do
      // not require rebuilding permissions or blocking the application UI.
      if (event === "TOKEN_REFRESHED") return;

      // Password setup has its own explicit completion handler.
      if (event === "USER_UPDATED") return;

      const nextUserId = nextSession?.user?.id || null;
      const currentUserId = loadedUserIdRef.current;

      // Supabase can emit SIGNED_IN again for an already active user. If this
      // user's context is already loaded, keep the current screen untouched.
      if (
        event === "SIGNED_IN" &&
        nextUserId &&
        nextUserId === loadedUserIdRef.current
      ) {
        return;
      }

      const currentRequest = ++requestId;

      // Only the first session restoration, an account change, or sign-out
      // should affect the full-screen authentication state.
      const isInitialRestore = event === "INITIAL_SESSION";
      const isAccountChange = nextUserId !== currentUserId;
      if (isInitialRestore || isAccountChange) setAuthLoading(true);
      setAuthError("");

      // Defer Supabase queries until the auth callback has completed.
      Promise.resolve().then(async () => {
        if (!mounted || currentRequest !== requestId) return;

        try {
          await loadUserContext(nextSession?.user);
          loadedUserIdRef.current = nextUserId;

          // Restore the last customer workspace page for this account.
          if (nextUserId) {
            try {
              const savedPage = localStorage.getItem(
                `stocknest:last-page:${nextUserId}`,
              );
              const allowedPages = NAV.flatMap((group) =>
                group.items.map(([name]) => name),
              );
              if (savedPage && allowedPages.includes(savedPage))
                setActive(savedPage);
            } catch (storageError) {
              console.warn(
                "Unable to restore the last StockNest page:",
                storageError,
              );
            }
          }
        } catch (error) {
          console.error("Unable to load StockNest user context:", error);

          if (mounted && currentRequest === requestId) {
            setRole("no_access");
            setShopName("");
            setAuthError(
              error?.message ||
                "Unable to verify your StockNest access. Please try again.",
            );
          }
        } finally {
          if (mounted && currentRequest === requestId) {
            setAuthLoading(false);
          }
        }
      });
    });

    return () => {
      mounted = false;
      requestId++;
      subscription?.unsubscribe();
    };
  }, []);

  const handleLogin = async (event) => {
    event.preventDefault();
    setAuthError("");
    setAuthSubmitting(true);
    try {
      await signIn(email.trim(), password);
      setPassword("");
    } catch (error) {
      setAuthError(
        error?.message || "Unable to sign in. Check your email and password.",
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSetInitialPassword = async (event) => {
    event.preventDefault();
    setAuthError("");

    if (newPassword.length < 8) {
      setAuthError("Your password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setAuthError("The passwords do not match.");
      return;
    }

    setAuthSubmitting(true);
    try {
      const updatedUser = await setInitialPassword(newPassword);
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordSetupRequired(false);
      await loadUserContextAfterPasswordSetup(updatedUser);
    } catch (error) {
      setAuthError(
        error?.message || "Unable to set your password. Please try again.",
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const loadUserContextAfterPasswordSetup = async (user) => {
    // Refresh the role and membership using the now-established account.
    setPasswordSetupRequired(false);
    setAuthLoading(true);
    try {
      const metadata = user?.user_metadata || {};
      setCurrentUser(
        metadata.full_name ||
          metadata.name ||
          user?.email?.split("@")[0] ||
          "Team member",
      );

      const { data: platformAdmin, error: platformAdminError } = await supabase
        .from("platform_admins")
        .select("user_id")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .maybeSingle();

      if (platformAdminError) throw platformAdminError;
      if (platformAdmin) {
        setCurrentBusinessId(null);
        setCurrentBranchId(null);
        setRole("platform_admin");
        setShopName("");
        setAuthError("");
        return;
      }

      const { error: invitationError } = await supabase.rpc(
        "stocknest_accept_business_invitations",
      );
      if (invitationError) throw invitationError;

      const { data: membership, error: membershipError } = await supabase
        .from("business_memberships")
        .select("business_id, role, status")
        .eq("user_id", user.id)
        .eq("status", "active")
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (membershipError) throw membershipError;
      if (!membership) {
        setCurrentBusinessId(null);
        setCurrentBranchId(null);
        setRole("no_access");
        setShopName("");
        setAuthError(
          "Your password is set, but no active business access was found. Contact your StockNest administrator.",
        );
        return;
      }

      const roleMap = {
        owner: "Owner",
        manager: "Trusted manager",
        staff: "Staff",
      };
      const resolvedRole = roleMap[String(membership.role).toLowerCase()];
      if (!resolvedRole) {
        setRole("no_access");
        setShopName("");
        setAuthError("Your business role is not recognised. Contact support.");
        return;
      }

      const { data: business, error: businessError } = await supabase
        .from("businesses")
        .select("name")
        .eq("id", membership.business_id)
        .maybeSingle();

      if (businessError) throw businessError;

      setCurrentBusinessId(membership.business_id);
      setRole(resolvedRole);
      setShopName(business?.name || "");
      setData((previous) => ({
        ...readStore(),
        shop: { ...readStore().shop, name: business?.name || "" },
      }));
      setAuthError("");
    } catch (error) {
      console.error("Unable to finish invited account setup:", error);
      setRole("no_access");
      setAuthError(
        error?.message ||
          "Your password was saved, but we could not finish setting up your business access. Please sign out and sign in again.",
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    setAuthError("");
    try {
      await signOut();
      setSession(null);
      setCurrentBusinessId(null);
      setCurrentBranchId(null);
      setRole("no_access");
      setPasswordSetupRequired(false);
      setNewPassword("");
      setConfirmNewPassword("");
      setCurrentUser("Team member");
      setShopName("");
      setData(readStore());
      setNotice("You have signed out");
    } catch (error) {
      setAuthError(error?.message || "Unable to sign out. Please try again.");
    }
  };

  // Operational records are loaded from the authenticated business database.
  // Do not persist this shared in-memory state in browser localStorage: that
  // would mix data between accounts on a shared device.
  useEffect(() => {
    const on = () => setOnline(true),
      off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => setNotice(""), 3000);
      return () => clearTimeout(t);
    }
  }, [notice]);

  // Load the signed-in business catalogue from Supabase. Browser state is only
  // a rendering cache; the database is the source of truth after every login.
  useEffect(() => {
    if (
      !currentBusinessId ||
      !session?.user?.id ||
      !["Owner", "Trusted manager", "Staff"].includes(role)
    )
      return;
    let active = true;
    (async () => {
      try {
        const canViewCosts = role !== "Staff";
        const result = await loadBusinessProducts(
          currentBusinessId,
          canViewCosts,
        );
        if (!active) return;
        const primaryBranch =
          result.branches.find((branch) => branch.is_primary) ||
          result.branches[0];
        setCurrentBranchId(primaryBranch?.id || null);
        setData((previous) => ({ ...previous, products: result.products }));
        if (!primaryBranch) {
          setNotice(
            "No accessible branch was found for this business. Contact the business owner.",
          );
        }
      } catch (error) {
        console.error("Unable to load business products from Supabase:", error);
        if (active)
          setNotice(
            error?.message ||
              "Products could not be loaded from the business database.",
          );
      }
    })();
    return () => {
      active = false;
    };
  }, [currentBusinessId, session?.user?.id, role]);

  useEffect(() => {
    if (
      !currentBusinessId ||
      !currentBranchId ||
      !session?.user?.id ||
      !["Owner", "Trusted manager"].includes(role)
    )
      return;
    let active = true;
    loadBusinessPurchases(currentBusinessId, currentBranchId)
      .then((purchases) => {
        if (active) setData((previous) => ({ ...previous, purchases }));
      })
      .catch((error) => {
        console.error("Unable to load purchase history:", error);
        if (active)
          setNotice(error?.message || "Purchase history could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [currentBusinessId, currentBranchId, session?.user?.id, role]);

  useEffect(() => {
    if (!currentBusinessId || !currentBranchId || !session?.user?.id || !["Owner", "Trusted manager", "Staff"].includes(role)) return;
    let active = true;
    loadBusinessSales(currentBusinessId, currentBranchId, role !== "Staff")
      .then((sales) => { if (active) setData((previous) => ({ ...previous, sales })); })
      .catch((error) => { console.error("Unable to load sales history:", error); if (active) setNotice(error?.message || "Sales history could not be loaded."); });
    return () => { active = false; };
  }, [currentBusinessId, currentBranchId, session?.user?.id, role]);

  useEffect(() => {
    if (!currentBusinessId || !currentBranchId || !session?.user?.id || !["Owner", "Trusted manager"].includes(role)) return;
    let active = true;
    loadBusinessDebts(currentBusinessId, currentBranchId)
      .then((debts) => { if (active) setData((previous) => ({ ...previous, debts })); })
      .catch((error) => { console.error("Unable to load debts:", error); if (active) setNotice(error?.message || "Debt records could not be loaded."); });
    return () => { active = false; };
  }, [currentBusinessId, currentBranchId, session?.user?.id, role]);

  useEffect(() => {
    if (!currentBusinessId || !session?.user?.id || role !== "Owner") return;
    let active = true;
    loadBusinessTeam(currentBusinessId)
      .then((team) => { if (active) setData((previous) => ({ ...previous, team })); })
      .catch((error) => { console.error("Unable to load team:", error); if (active) setNotice(error?.message || "Team members could not be loaded."); });
    return () => { active = false; };
  }, [currentBusinessId, session?.user?.id, role]);

  const update = (patch) => setData((prev) => ({ ...prev, ...patch }));
  const products = data.products || [];
  const lowProducts = products.filter((p) => p.stock <= p.reorderLevel);
  const batches = products.flatMap((p) =>
    (p.batches || [])
      .filter((b) => b.expiry && b.qty > 0)
      .map((b) => ({
        ...b,
        product: p.name,
        productId: p.id,
        category: p.category,
        days: dateDiff(b.expiry),
      })),
  );
  const expiring = batches
    .filter((b) => b.days >= 0 && b.days <= Number(data.shop.expiryDays || 90))
    .sort((a, b) => a.days - b.days);
  const expired = batches.filter((b) => b.days < 0);
  const totalStockValue = products.reduce(
    (sum, p) => sum + p.stock * p.costPrice,
    0,
  );
  const todaySales = data.sales.filter((s) => s.date === today());
  const todayRevenue = todaySales.reduce((sum, s) => sum + s.total, 0);
  const todayProfit =
    todaySales.reduce((sum, s) => sum + s.profit, 0) -
    data.expenses
      .filter((e) => e.date === today())
      .reduce((sum, e) => sum + e.amount, 0);
  const debtTotal = data.debts.reduce(
    (sum, d) => sum + Math.max(0, d.amount - d.paid),
    0,
  );
  const totalReceivable = data.debts.filter((d) => d.amount > d.paid).length;
  const salesLast7 = Array.from({ length: 7 }, (_, i) => {
    const date = ago(6 - i);
    const list = data.sales.filter((s) => s.date === date);
    return {
      day: new Date(`${date}T00:00:00`).toLocaleDateString("en-NG", {
        weekday: "short",
      }),
      revenue: list.reduce((n, s) => n + s.total, 0),
      profit: list.reduce((n, s) => n + s.profit, 0),
    };
  });
  const categoryData = Object.entries(
    products.reduce((acc, p) => {
      acc[p.category] = (acc[p.category] || 0) + p.stock;
      return acc;
    }, {}),
  ).map(([name, value]) => ({ name, value }));
  const recentSales = [...data.sales]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const recentActivity = [
    ...data.sales.map((s) => ({
      id: s.id,
      type: "Sale recorded",
      name: s.product,
      detail: `${s.qty} ${products.find((p) => p.id === s.productId)?.unit || "units"} sold`,
      date: s.date,
      icon: ShoppingCart,
      tone: "blue",
    })),
    ...data.purchases.map((p) => ({
      id: p.id,
      type: "Stock received",
      name: p.product,
      detail: `${p.qty} units received`,
      date: p.date,
      icon: PackagePlus,
      tone: "green",
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const openModal = (type, record = null) => {
    const managerOnly = ["product", "purchase", "debt", "repayment", "expense", "adjustment"];
    if (managerOnly.includes(type) && !isFinance) {
      setNotice("This action is restricted to the Owner and Trusted Manager.");
      return;
    }
    if (type === "team" && !isOwner) {
      setNotice("Only the Owner can manage team members.");
      return;
    }
    setModal({ type, record });
  };
  const closeModal = () => setModal(null);
  const setPage = (name) => {
    const restrictedFinancePages = ["Debts", "Reports"];
    const restrictedOwnerPages = ["Team", "Settings"];
    if (restrictedFinancePages.includes(name) && !isFinance) {
      setNotice("This page is restricted to the Owner and Trusted Manager.");
      name = "Dashboard";
    }
    if (restrictedOwnerPages.includes(name) && !isOwner) {
      setNotice("Only the Owner can access this page.");
      name = "Dashboard";
    }
    setActive(name);
    setMobileOpen(false);
    setQuery("");
    const userId = session?.user?.id;
    if (userId) {
      try {
        localStorage.setItem(`stocknest:last-page:${userId}`, name);
      } catch (error) {
        console.warn("Unable to save the current StockNest page:", error);
      }
    }
  };
  const adjustStock = (
    productId,
    qty,
    kind,
    expiry = "",
    reason = "Stock adjustment",
  ) => {
    update({
      products: products.map((p) => {
        if (p.id !== productId) return p;
        const next = [...(p.batches || [])];
        if (kind === "add")
          next.push({ id: uid(), qty: Number(qty), expiry, cost: p.costPrice });
        else {
          let remaining = Number(qty);
          for (const b of next.sort((a, b) =>
            String(a.expiry || "9999").localeCompare(
              String(b.expiry || "9999"),
            ),
          )) {
            const take = Math.min(b.qty, remaining);
            b.qty -= take;
            remaining -= take;
            if (remaining <= 0) break;
          }
        }
        return {
          ...p,
          stock: Math.max(
            0,
            p.stock + (kind === "add" ? Number(qty) : -Number(qty)),
          ),
          batches: next.filter((b) => b.qty > 0),
        };
      }),
    });
  };

  const saveProduct = async (form) => {
    if (!currentBusinessId || !currentBranchId) {
      setNotice(
        "Your business branch is not ready. Please refresh and try again.",
      );
      return false;
    }
    if (!["Owner", "Trusted manager"].includes(role)) {
      setNotice("Only the Owner or Trusted Manager can add or edit products.");
      return false;
    }

    try {
      if (modal.record) {
        await updateBusinessProduct({
          businessId: currentBusinessId,
          productId: modal.record.id,
          form,
        });
        setNotice("Product details saved to the business database.");
      } else {
        await createBusinessProduct({
          businessId: currentBusinessId,
          branchId: currentBranchId,
          form,
        });
        setNotice("Product and opening stock saved successfully.");
      }

      // The RPC has committed successfully. Close the form before refreshing;
      // a read failure must never make the user retry an already-saved insert.
      closeModal();
      try {
        const refreshed = await loadBusinessProducts(currentBusinessId, true);
        setData((previous) => ({ ...previous, products: refreshed.products }));
      } catch (refreshError) {
        console.error(
          "Product saved, but the catalogue refresh failed:",
          refreshError,
        );
        setNotice(
          "Product saved successfully. Refresh the page if it does not appear yet.",
        );
      }
      return true;
    } catch (error) {
      console.error("Unable to save product to Supabase:", error);
      setNotice(
        error?.message ||
          "The product could not be saved. Your form draft has been kept.",
      );
      return false;
    }
  };
  const saveSale = async (form) => {
    if (!currentBusinessId || !currentBranchId) {
      setNotice("Your business branch is not ready. Please refresh and try again.");
      return false;
    }
    const product = products.find((p) => p.id === form.productId);
    if (!product) return false;
    const qty = Number(form.qty);
    const price = Number(form.unitPrice);
    const paid = form.payment === "Credit" ? Number(form.paid || 0) : qty * price;
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price < 0) {
      setNotice("Enter a valid quantity and selling price.");
      return false;
    }
    if (paid < 0 || paid > qty * price) {
      setNotice("Amount paid must be between zero and the sale total.");
      return false;
    }
    try {
      await createBusinessSale({
        businessId: currentBusinessId,
        branchId: currentBranchId,
        form: { ...form, quantity: qty, unitPrice: price, amountPaid: paid },
      });
      closeModal();
      setNotice("Sale recorded successfully and stock updated.");
      try {
        const [refreshedProducts, refreshedSales] = await Promise.all([
          loadBusinessProducts(currentBusinessId, role !== "Staff"),
          loadBusinessSales(currentBusinessId, currentBranchId, role !== "Staff"),
        ]);
        setData((previous) => ({ ...previous, products: refreshedProducts.products, sales: refreshedSales }));
      } catch (refreshError) {
        console.error("Sale saved, but refresh failed:", refreshError);
        setNotice("Sale saved successfully. Refresh the page if the updated stock is not visible yet.");
      }
      return true;
    } catch (error) {
      console.error("Unable to record sale:", error);
      setNotice(error?.message || "Sale could not be recorded. Your form draft has been kept.");
      return false;
    }
  };
  const savePurchase = async (form) => {
    if (!currentBusinessId || !currentBranchId) {
      setNotice(
        "Your business branch is not ready. Please refresh and try again.",
      );
      return false;
    }
    if (!["Owner", "Trusted manager"].includes(role)) {
      setNotice("Only the Owner or Trusted Manager can record purchases.");
      return false;
    }
    const lines = form.purchaseLines || [];
    if (
      !form.supplier?.trim() ||
      !lines.length ||
      lines.some(
        (line) =>
          !line.productId ||
          Number(line.quantity) <= 0 ||
          Number(line.unitCost) < 0,
      )
    ) {
      setNotice(
        "Enter a supplier and complete every purchase line with a product, quantity and cost.",
      );
      return false;
    }
    try {
      await receiveBusinessPurchase({
        businessId: currentBusinessId,
        branchId: currentBranchId,
        form,
      });
      closeModal();
      setNotice(
        "Purchase received successfully. Stock batches have been updated.",
      );
      try {
        const [refreshedProducts, refreshedPurchases] = await Promise.all([
          loadBusinessProducts(currentBusinessId, true),
          loadBusinessPurchases(currentBusinessId, currentBranchId),
        ]);
        setData((previous) => ({
          ...previous,
          products: refreshedProducts.products,
          purchases: refreshedPurchases,
        }));
      } catch (refreshError) {
        console.error("Purchase saved, but refresh failed:", refreshError);
        setNotice(
          "Purchase saved successfully. Refresh the page if the updated stock is not visible yet.",
        );
      }
      return true;
    } catch (error) {
      console.error("Unable to record purchase:", error);
      setNotice(
        error?.message ||
          "Purchase could not be recorded. Your form draft has been kept.",
      );
      return false;
    }
  };
  const saveDebtPayment = async (form) => {
    try {
      await recordBusinessDebtPayment({
        debtId: modal.record.id,
        amount: Number(form.amount),
        paymentType: ({ Cash: "cash", Transfer: "bank_transfer", POS: "pos", Card: "card", "Mobile money": "mobile_money", Other: "other" })[form.payment || "Cash"],
        reference: form.reference,
        paidAt: form.date,
      });
      const debts = await loadBusinessDebts(currentBusinessId, currentBranchId);
      setData((previous) => ({ ...previous, debts }));
      closeModal();
      setNotice("Repayment saved to the business database");
      return true;
    } catch (error) {
      console.error("Unable to record debt repayment:", error);
      setNotice(error?.message || "Repayment could not be saved. No changes were made.");
      return false;
    }
  };
  const saveDebt = async (form) => {
    try {
      await createBusinessDebt({ businessId: currentBusinessId, branchId: currentBranchId, form });
      const debts = await loadBusinessDebts(currentBusinessId, currentBranchId);
      setData((previous) => ({ ...previous, debts }));
      closeModal();
      setNotice("Debt saved permanently to the business database");
      return true;
    } catch (error) {
      console.error("Unable to create debt:", error);
      setNotice(error?.message || "Debt could not be saved. Your form draft has been kept.");
      return false;
    }
  };
  const saveExpense = (form) => {
    update({
      expenses: [
        {
          id: uid(),
          date: form.date || today(),
          ...form,
          amount: Number(form.amount),
        },
        ...data.expenses,
      ],
    });
    closeModal();
    setNotice("Expense recorded");
    return true;
  };
  const saveAdjustment = (form) => {
    adjustStock(
      form.productId,
      Number(form.qty),
      form.kind,
      form.expiry,
      form.reason,
    );
    closeModal();
    setNotice("Inventory quantity updated");
    return true;
  };
  const addTeamMember = async (form) => {
    if (role !== "Owner") { setNotice("Only the Owner can invite team members."); return false; }
    try {
      await inviteBusinessMember({ businessId: currentBusinessId, branchId: currentBranchId, email: form.email, fullName: form.name, role: form.role });
      const team = await loadBusinessTeam(currentBusinessId);
      setData((previous) => ({ ...previous, team }));
      closeModal();
      setNotice("Team invitation sent. The member must accept it and set a password.");
      return true;
    } catch (error) {
      console.error("Unable to invite team member:", error);
      setNotice(error?.message || "Invitation could not be sent.");
      return false;
    }
  };
  const handleRemoveTeamMember = async (member) => {
    if (role !== "Owner" || member.role === "Owner") return;
    if (!window.confirm(`Remove ${member.name} from this business? Their account will no longer have business access.`)) return;
    try {
      await removeBusinessMember(member.id);
      const team = await loadBusinessTeam(currentBusinessId);
      setData((previous) => ({ ...previous, team }));
      setNotice(`${member.name} has been removed from this business.`);
    } catch (error) {
      console.error("Unable to remove team member:", error);
      setNotice(error?.message || "Team member could not be removed.");
    }
  };

  const exportProducts = () =>
    csvDownload("stocknest-inventory.csv", [
      [
        "Product",
        "SKU",
        "Category",
        "Stock",
        "Unit",
        "Cost price",
        "Selling price",
        "Reorder level",
      ],
      ...products.map((p) => [
        p.name,
        p.sku,
        p.category,
        p.stock,
        p.unit,
        p.costPrice,
        p.sellingPrice,
        p.reorderLevel,
      ]),
    ]);
  const exportSales = () =>
    csvDownload("stocknest-sales.csv", [
      [
        "Date",
        "Product",
        "Quantity",
        "Customer",
        "Payment",
        "Revenue",
        "Cost",
        "Profit",
      ],
      ...data.sales.map((s) => [
        s.date,
        s.product,
        s.qty,
        s.customer,
        s.payment,
        s.total,
        s.cost,
        s.profit,
      ]),
    ]);
  const exportDebts = () =>
    csvDownload("stocknest-debts.csv", [
      ["Customer", "Phone", "Description", "Date", "Amount", "Paid", "Balance"],
      ...data.debts.map((d) => [
        d.customer,
        d.phone,
        d.description,
        d.date,
        d.amount,
        d.paid,
        d.amount - d.paid,
      ]),
    ]);

  const renderDashboard = () => (
    <>
      <SectionHeading
        eyebrow="YOUR SHOP AT A GLANCE"
        title={`${greeting}, ${currentUser.split(" ")[0] || "there"} 👋`}
        description="Here’s what’s happening in your shop today."
        action={
          <div className="heading-actions">
            <span className="date-pill">
              <CalendarDays size={15} />
              {shortDate(today())}
            </span>
            <Button onClick={() => openModal("sale")} icon={Plus}>
              Record sale
            </Button>
          </div>
        }
      />
      <div className="stat-grid">
        <StatCard
          label="Inventory value"
          value={money(totalStockValue)}
          icon={Boxes}
          tone="green"
          change="8.2%"
          note="vs. last month"
        />
        <StatCard
          label="Today's sales"
          value={money(todayRevenue)}
          icon={ShoppingCart}
          tone="blue"
          change="12.5%"
          note={`${todaySales.length} transactions today`}
        />
        <StatCard
          label="Today's profit"
          value={money(todayProfit)}
          icon={TrendingUp}
          tone="purple"
          change="6.4%"
          note="after recorded expenses"
          hide={!isFinance}
        />
        <StatCard
          label="Outstanding debts"
          value={money(debtTotal)}
          icon={HandCoins}
          tone="orange"
          note={`${totalReceivable} customers with balances`}
          hide={!isFinance}
        />
      </div>
      <div className="dashboard-grid">
        <div className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h3>Sales overview</h3>
              <p>Revenue performance over the last 7 days</p>
            </div>
            <Badge tone="green">This week</Badge>
          </div>
          <div className="chart-legend">
            <span>
              <i className="legend-dot green-dot" />
              Revenue
            </span>
            {isFinance && (
              <span>
                <i className="legend-dot purple-dot" />
                Profit
              </span>
            )}
          </div>
          <div className="chart-area">
            <Suspense fallback={null}>
              <DashboardSalesChart
                salesLast7={salesLast7}
                isFinance={isFinance}
                money={money}
              />
            </Suspense>
          </div>
        </div>
        <div className="panel alerts-panel">
          <div className="panel-heading">
            <div>
              <h3>Needs your attention</h3>
              <p>Items that may need action</p>
            </div>
            <span className="alert-count">
              {lowProducts.length + expiring.length + expired.length}
            </span>
          </div>
          <div className="alert-list">
            {lowProducts.slice(0, 3).map((p) => (
              <div className="alert-row" key={p.id}>
                <span className="alert-icon orange-bg">
                  <Package size={17} />
                </span>
                <div className="alert-copy">
                  <b>{p.name}</b>
                  <span>
                    Only {p.stock} {p.unit} left
                  </span>
                </div>
                <Badge tone="orange">Low stock</Badge>
              </div>
            ))}
            {expiring.slice(0, 3).map((b) => (
              <div className="alert-row" key={b.id}>
                <span className="alert-icon purple-bg">
                  <CalendarClock size={17} />
                </span>
                <div className="alert-copy">
                  <b>{b.product}</b>
                  <span>
                    {b.days === 0
                      ? "Expires today"
                      : `Expires in ${b.days} days`}
                  </span>
                </div>
                <Badge tone={b.days <= 30 ? "red" : "purple"}>Expiring</Badge>
              </div>
            ))}
            {expired.slice(0, 2).map((b) => (
              <div className="alert-row" key={b.id}>
                <span className="alert-icon red-bg">
                  <AlertTriangle size={17} />
                </span>
                <div className="alert-copy">
                  <b>{b.product}</b>
                  <span>Expired {Math.abs(b.days)} days ago</span>
                </div>
                <Badge tone="red">Expired</Badge>
              </div>
            ))}
            {!lowProducts.length && !expiring.length && !expired.length && (
              <div className="quiet-state">
                <CheckCircle2 size={20} />
                All clear! No urgent stock alerts.
              </div>
            )}
          </div>
          <button
            className="text-link"
            onClick={() => setPage("Expiry alerts")}
          >
            View all alerts <ArrowRight size={14} />
          </button>
        </div>
      </div>
      <div className="lower-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Recent activity</h3>
              <p>Latest movement in your shop</p>
            </div>
            <button
              className="text-link"
              onClick={() => setPage("Daily sales")}
            >
              See all <ArrowRight size={14} />
            </button>
          </div>
          <div className="activity-list">
            {recentActivity.map((a) => (
              <div className="activity-row" key={a.id}>
                <span className={`activity-icon ${a.tone}`}>
                  <a.icon size={17} />
                </span>
                <div className="activity-copy">
                  <b>{a.name}</b>
                  <span>
                    {a.type} · {a.detail}
                  </span>
                </div>
                <time>{fmtDateTime(a.date)}</time>
              </div>
            ))}
          </div>
        </div>
        <div className="panel quick-panel">
          <div className="panel-heading">
            <div>
              <h3>Quick actions</h3>
              <p>Get things done faster</p>
            </div>
            <Sparkles size={19} className="sparkle" />
          </div>
          <div className="quick-actions">
            <button onClick={() => openModal("sale")}>
              <span className="quick-icon blue-bg">
                <ShoppingCart size={18} />
              </span>
              <span>
                <b>Record a sale</b>
                <small>Log items sold today</small>
              </span>
              <ChevronRight size={17} />
            </button>
            {isFinance && <button onClick={() => openModal("purchase")}>
              <span className="quick-icon green-bg">
                <PackagePlus size={18} />
              </span>
              <span>
                <b>Receive stock</b>
                <small>Add new stock to inventory</small>
              </span>
              <ChevronRight size={17} />
            </button>}
            {isFinance && <button onClick={() => openModal("product")}>
              <span className="quick-icon purple-bg">
                <Plus size={18} />
              </span>
              <span>
                <b>Add a product</b>
                <small>Create a product record</small>
              </span>
              <ChevronRight size={17} />
            </button>}
            {isFinance && <button onClick={() => openModal("expense")}>
              <span className="quick-icon orange-bg">
                <Wallet size={18} />
              </span>
              <span>
                <b>Record an expense</b>
                <small>Log shop running costs</small>
              </span>
              <ChevronRight size={17} />
            </button>}
          </div>
        </div>
      </div>
    </>
  );

  const renderProducts = () => (
    <>
      <SectionHeading
        eyebrow="PRODUCT CATALOGUE"
        title="Products"
        description="Manage your shop items, pricing and product details."
        action={
          isFinance ? (
            <Button onClick={() => openModal("product")} icon={Plus}>
              Add product
            </Button>
          ) : null
        }
      />
      <div className="toolbar">
        <div className="search-box">
          <Search size={17} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products or SKU..."
          />
        </div>
        <div className="toolbar-right">
          <select
            className="select-control"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option>All categories</option>
            {[...new Set(products.map((p) => p.category))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <Button variant="secondary" icon={Download} onClick={exportProducts}>
            Export
          </Button>
        </div>
      </div>
      <div className="panel table-panel">
        <div className="table-topline">
          <div>
            <b>{products.length} products</b>
            <span> · Product catalogue</span>
          </div>
          <span className="muted-small">Updated just now</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>PRODUCT</th>
                <th>SKU</th>
                <th>CATEGORY</th>
                <th>STOCK</th>
                <th>COST PRICE</th>
                <th>SELLING PRICE</th>
                <th>STATUS</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products
                .filter(
                  (p) =>
                    (p.name.toLowerCase().includes(query.toLowerCase()) ||
                      p.sku.toLowerCase().includes(query.toLowerCase())) &&
                    (categoryFilter === "All categories" ||
                      p.category === categoryFilter),
                )
                .map((p) => (
                  <tr key={p.id}>
                    <td>
                      <button type="button" onClick={() => setSelectedProduct(p)} style={{ border: 0, background: "transparent", padding: 0, textAlign: "left", color: "inherit", cursor: "pointer" }} aria-label={`View ${p.name} details`}>
                      <div className="product-cell">
                        <span
                          className={`product-thumb ${p.category === "Medicines" ? "thumb-mint" : p.category === "Medical Equipment" ? "thumb-blue" : p.category === "Wellness" || p.category === "Grains & Cereals" ? "thumb-yellow" : "thumb-pink"}`}
                        >
                          <Package size={19} />
                        </span>
                        <span>
                          <b>{p.name}</b>
                          <small>{p.unit}</small>
                        </span>
                      </div>
                      </button>
                    </td>
                    <td className="mono">{p.sku}</td>
                    <td>{p.category}</td>
                    <td>
                      <b>{p.stock}</b>{" "}
                      <span className="muted-small">{p.unit}</span>
                    </td>
                    <td>{money(p.costPrice)}</td>
                    <td>{money(p.sellingPrice)}</td>
                    <td>
                      {p.stock <= p.reorderLevel ? (
                        <Badge tone="orange">Low stock</Badge>
                      ) : (
                        <Badge tone="green">In stock</Badge>
                      )}
                    </td>
                    <td>
                      {isFinance && (
                        <button
                          className="icon-button small"
                          onClick={() => openModal("product", p)}
                          aria-label={`Edit ${p.name}`}
                        >
                          <Pencil size={15} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {!products.length && (
            <EmptyState
              title="No products yet"
              description="Add your first product to start managing stock."
              action={
                isFinance ? (
                  <Button onClick={() => openModal("product")}>
                    Add product
                  </Button>
                ) : null
              }
            />
          )}
        </div>
      </div>
    </>
  );

  const renderInventory = () => (
    <>
      <SectionHeading
        eyebrow="STOCK CONTROL"
        title="Inventory"
        description="See what is available, what is running low and what needs replenishing."
        action={
          <Button
            onClick={() => openModal("adjustment")}
            icon={SlidersHorizontal}
          >
            Adjust stock
          </Button>
        }
      />
      <div className="stat-grid compact-stats">
        <StatCard
          label="Total product types"
          value={products.length}
          icon={Package}
          tone="blue"
          note="Active catalogue"
        />
        <StatCard
          label="Total units in stock"
          value={products.reduce((s, p) => s + p.stock, 0).toLocaleString()}
          icon={Boxes}
          tone="green"
          note="Across all products"
        />
        <StatCard
          label="Low-stock products"
          value={lowProducts.length}
          icon={AlertTriangle}
          tone="orange"
          note="Below reorder level"
        />
        <StatCard
          label="Inventory value"
          value={money(totalStockValue)}
          icon={CircleDollarSign}
          tone="purple"
          note="At current cost price"
        />
      </div>
      <div className="panel table-panel">
        <div className="panel-heading table-panel-heading">
          <div>
            <h3>Stock levels</h3>
            <p>Current quantities against reorder levels</p>
          </div>
          <div className="search-box compact-search">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find an item..."
            />
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>PRODUCT</th>
                <th>AVAILABLE</th>
                <th>REORDER LEVEL</th>
                <th>STOCK LEVEL</th>
                <th>STOCK VALUE</th>
                <th>STATUS</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products
                .filter((p) =>
                  p.name.toLowerCase().includes(query.toLowerCase()),
                )
                .map((p) => (
                  <tr key={p.id}>
                    <td>
                      <b>{p.name}</b>
                      <small className="block-muted">{p.sku}</small>
                    </td>
                    <td>
                      <b>
                        {p.stock} {p.unit}
                      </b>
                    </td>
                    <td>
                      {p.reorderLevel} {p.unit}
                    </td>
                    <td>
                      <div className="stock-progress">
                        <span>
                          <i
                            style={{
                              width: `${Math.min(100, (p.stock / Math.max(p.reorderLevel * 2, 1)) * 100)}%`,
                              background:
                                p.stock <= p.reorderLevel
                                  ? "#e59b42"
                                  : "#20a477",
                            }}
                          />
                        </span>
                      </div>
                    </td>
                    <td>{money(p.stock * p.costPrice)}</td>
                    <td>
                      {p.stock <= p.reorderLevel ? (
                        <Badge tone="orange">Reorder now</Badge>
                      ) : (
                        <Badge tone="green">Healthy</Badge>
                      )}
                    </td>
                    <td>
                      <button
                        className="icon-button small"
                        onClick={() => openModal("adjustment", p)}
                      >
                        <SlidersHorizontal size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  const renderProductDetails = () => selectedProduct && (
    <Modal title={selectedProduct.name} subtitle={`Product details · ${selectedProduct.sku || "No SKU"}`} onClose={() => setSelectedProduct(null)} wide>
      <div style={{ padding: 20, display: "grid", gap: 18 }}>
        <div className="stat-grid compact-stats">
          <StatCard label="Current stock" value={`${selectedProduct.stock} ${selectedProduct.unit}`} icon={Package} tone="green" note="Across recorded batches" />
          <StatCard label="Reorder level" value={`${selectedProduct.reorderLevel} ${selectedProduct.unit}`} icon={AlertTriangle} tone="orange" note="Restock threshold" />
          <StatCard label="Selling price" value={money(selectedProduct.sellingPrice)} icon={ShoppingBag} tone="blue" note="Current catalogue price" />
          {isFinance && <StatCard label="Weighted batch cost" value={money(selectedProduct.costPrice)} icon={CircleDollarSign} tone="purple" note="Based on remaining stock" />}
        </div>
        <div className="panel table-panel">
          <div className="panel-heading"><div><h3>Batch history</h3><p>Individual receipts, expiry dates and remaining quantities</p></div></div>
          <div className="table-scroll"><table><thead><tr><th>BATCH NUMBER</th><th>RECEIVED QTY</th><th>REMAINING</th>{isFinance && <th>UNIT COST</th>}<th>EXPIRY DATE</th></tr></thead>
          <tbody>{(selectedProduct.batches || []).map((batch) => <tr key={batch.id}><td>{batch.batchNumber || "—"}</td><td>{batch.receivedQty ?? batch.qty} {selectedProduct.unit}</td><td>{batch.qty} {selectedProduct.unit}</td>{isFinance && <td>{money(batch.cost)}</td>}<td>{batch.expiry ? shortDate(batch.expiry) : "Not recorded"}</td></tr>)}</tbody></table>
          {!(selectedProduct.batches || []).length && <EmptyState title="No batch history available" description="New stock received through Purchases will appear here." />}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end" }}><Button onClick={() => { const product = selectedProduct; setSelectedProduct(null); openModal("product", product); }} icon={Pencil}>Edit product</Button></div>
      </div>
    </Modal>
  );

  const renderSales = () => (
    <>
      <SectionHeading
        eyebrow="DAILY OPERATIONS"
        title="Daily sales"
        description="Record what the shop sold and keep your stock figures up to date."
        action={
          <Button onClick={() => openModal("sale")} icon={Plus}>
            Record sale
          </Button>
        }
      />
      <div className="stat-grid compact-stats">
        <StatCard
          label="Today's revenue"
          value={money(todayRevenue)}
          icon={Wallet}
          tone="green"
          note={`${todaySales.length} entries today`}
        />
        <StatCard
          label="Units sold today"
          value={todaySales.reduce((s, x) => s + x.qty, 0)}
          icon={ShoppingCart}
          tone="blue"
          note="Across all products"
        />
        <StatCard
          label="Sales on credit"
          value={money(
            todaySales
              .filter((s) => s.payment === "Credit")
              .reduce((s, x) => s + x.total - x.paid, 0),
          )}
          icon={CreditCard}
          tone="orange"
          note="Unpaid balances"
        />
        <StatCard
          label="Gross profit today"
          value={money(todaySales.reduce((s, x) => s + x.profit, 0))}
          icon={TrendingUp}
          tone="purple"
          hide={!isFinance}
          note="Before expenses"
        />
      </div>
      <div className="panel table-panel">
        <div className="panel-heading table-panel-heading">
          <div><h3>Sales history</h3><p>Complete sales transactions and payment records</p></div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input value={salesSearch} onChange={(e) => setSalesSearch(e.target.value)} placeholder="Search product or customer" aria-label="Search sales" />
            <select value={salesDateFilter} onChange={(e) => setSalesDateFilter(e.target.value)} aria-label="Filter sales by date"><option value="all">All time</option><option value="today">Today</option><option value="yesterday">Yesterday</option><option value="week">This week</option><option value="month">This month</option><option value="custom">Custom range</option></select>
            {salesDateFilter === "custom" && <><input type="date" value={salesStartDate} onChange={(e) => setSalesStartDate(e.target.value)} aria-label="Sales start date"/><input type="date" value={salesEndDate} onChange={(e) => setSalesEndDate(e.target.value)} aria-label="Sales end date"/></>}
            <Button variant="secondary" icon={Download} onClick={exportSales}>Export sales</Button>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>DATE</th>
                <th>PRODUCT</th>
                <th>CUSTOMER</th>
                <th>QTY</th>
                <th>PAYMENT</th>
                <th>AMOUNT</th>
                <th>RECORDED BY</th>
              </tr>
            </thead>
            <tbody>
              {[...data.sales].filter((sale) => {
                const date = String(sale.date || "").slice(0, 10);
                const now = new Date();
                const todayKey = today();
                const yesterdayKey = ago(1);
                const weekStart = new Date(now); weekStart.setDate(now.getDate() - ((now.getDay() + 6) % 7));
                const monthKey = todayKey.slice(0, 7);
                const matchesDate = salesDateFilter === "all" || (salesDateFilter === "today" && date === todayKey) || (salesDateFilter === "yesterday" && date === yesterdayKey) || (salesDateFilter === "week" && date >= weekStart.toISOString().slice(0, 10) && date <= todayKey) || (salesDateFilter === "month" && date.startsWith(monthKey)) || (salesDateFilter === "custom" && (!salesStartDate || date >= salesStartDate) && (!salesEndDate || date <= salesEndDate));
                const q = salesSearch.trim().toLowerCase();
                return matchesDate && (!q || `${sale.product} ${sale.customer} ${sale.saleNumber || ""}`.toLowerCase().includes(q));
              }).sort((a, b) => String(b.date).localeCompare(String(a.date))).map((s) => (
                  <React.Fragment key={s.id}>
                    <tr onClick={() => setExpandedSaleId(expandedSaleId === s.id ? null : s.id)} style={{ cursor: "pointer" }}>
                      <td>{shortDate(s.date)}</td><td><b>{s.product}</b><small className="block-muted">{s.saleNumber || "Sale details"}</small></td><td>{s.customer || "Walk-in customer"}</td><td>{s.qty}</td>
                      <td><Badge tone={s.payment === "Credit" ? "orange" : "green"}>{s.payment}</Badge></td>
                      <td><b>{money(s.total)}</b>{s.payment === "Credit" && <small className="block-muted">Paid {money(s.paid)}</small>}</td><td>{s.by || "—"}</td>
                    </tr>
                    {expandedSaleId === s.id && <tr><td colSpan="7"><div style={{ padding: 12, background: "var(--surface-muted, #f8faf9)", borderRadius: 10 }}><b>Transaction details</b>{(s.items || []).map((item, index) => <p key={`${s.id}-item-${index}`}>Product: {item.product} · Quantity: {item.qty} {item.unit} · Unit price: {money(item.unitPrice)} · Line total: {money(item.total)}</p>)}<p>Payment: {s.payment} · Paid: {money(s.paid)} · Balance: {money(Math.max(0, s.total - s.paid))}</p>{isFinance && <p>Cost: {money(s.cost)} · Gross profit: {money(s.profit)}</p>}<p>Customer: {s.customer || "Walk-in customer"} · Recorded by: {s.by || "—"}</p></div></td></tr>}
                  </React.Fragment>
                ))}
            </tbody>
          </table>
          {!data.sales.length && (
            <EmptyState
              title="No sales recorded"
              description="Sales entered here will update inventory automatically."
              action={
                <Button onClick={() => openModal("sale")}>
                  Record first sale
                </Button>
              }
            />
          )}
        </div>
      </div>
    </>
  );

  const renderPurchases = () => (
    <>
      <SectionHeading
        eyebrow="STOCK RECEIVING"
        title="Purchases"
        description="Record new stock received from suppliers and keep batch details."
        action={
          isFinance ? (
            <Button onClick={() => openModal("purchase")} icon={Plus}>
              Record purchase
            </Button>
          ) : null
        }
      />
      <div className="stat-grid compact-stats">
        <StatCard
          label="Purchase entries"
          value={data.purchases.length}
          icon={ClipboardList}
          tone="blue"
          note="All recorded deliveries"
        />
        <StatCard
          label="Total purchase value"
          value={money(data.purchases.reduce((s, p) => s + p.total, 0))}
          icon={CircleDollarSign}
          tone="green"
          note="Recorded purchase costs"
        />
        <StatCard
          label="Suppliers"
          value={new Set(data.purchases.map((p) => p.supplier)).size}
          icon={Truck}
          tone="purple"
          note="Across purchase history"
        />
        <StatCard
          label="Received today"
          value={data.purchases
            .filter((p) => p.date === today())
            .reduce((s, p) => s + p.qty, 0)}
          icon={PackageCheck}
          tone="orange"
          note="Units received today"
        />
      </div>
      <div className="panel table-panel">
        <div className="panel-heading table-panel-heading">
          <div>
            <h3>Purchase history</h3>
            <p>Stock received and supplier records</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>DATE</th>
                <th>PRODUCT</th>
                <th>SUPPLIER</th>
                <th>QUANTITY</th>
                <th>PRODUCT LINES</th>
                <th>TOTAL COST</th>
                <th>DETAILS</th>
                <th>RECORDED BY</th>
              </tr>
            </thead>
            <tbody>
              {[...data.purchases]
                .sort((a, b) => String(b.date).localeCompare(String(a.date)))
                .map((p) => (
                  <React.Fragment key={p.id}>
                    <tr>
                      <td>{shortDate(p.date)}</td>
                      <td><b>{p.product}</b></td>
                      <td>{p.supplier}</td>
                      <td>{p.qty}</td>
                      <td>{p.items?.length || 0} batches / lines</td>
                      <td><b>{money(p.total)}</b></td>
                      <td><Button size="sm" variant="secondary" onClick={() => setExpandedPurchaseId(expandedPurchaseId === p.id ? null : p.id)}>{expandedPurchaseId === p.id ? "Hide details" : "View details"}</Button></td>
                      <td>{p.by || "—"}</td>
                    </tr>
                    {expandedPurchaseId === p.id && (
                      <tr><td colSpan="8"><div style={{ padding: 12, background: "var(--surface-muted, #f8faf9)", borderRadius: 10 }}>
                        <p><b>Invoice:</b> {p.purchaseNumber || "—"} · <b>Supplier:</b> {p.supplier} · <b>Date:</b> {shortDate(p.date)}</p>
                        <div className="table-scroll"><table><thead><tr><th>PRODUCT</th><th>BATCH</th><th>QUANTITY</th><th>UNIT COST</th><th>LINE TOTAL</th><th>EXPIRY</th></tr></thead><tbody>
                          {(p.items || []).map((item, index) => <tr key={`${p.id}-${index}`}><td>{item.product}</td><td>{item.batchNumber || "—"}</td><td>{item.qty} {item.unit}</td><td>{money(item.costPrice)}</td><td>{money(item.total)}</td><td>{item.expiry ? shortDate(item.expiry) : "Not recorded"}</td></tr>)}
                        </tbody></table></div>
                        {p.notes && <p>Notes: {p.notes}</p>}
                        <p><b>Invoice total: {money(p.total)}</b></p>
                      </div></td></tr>
                    )}
                  </React.Fragment>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  const renderExpiry = () => (
    <>
      <SectionHeading
        eyebrow="PRODUCT SAFETY"
        title="Expiry tracking"
        description="Keep an eye on batches approaching their expiry dates."
        action={
          <Button
            variant="secondary"
            onClick={() => setPage("Inventory")}
            icon={Boxes}
          >
            View inventory
          </Button>
        }
      />
      <div className="stat-grid compact-stats">
        <StatCard
          label="Expiring soon"
          value={expiring.length}
          icon={CalendarClock}
          tone="orange"
          note={`Within ${data.shop.expiryDays} days`}
        />
        <StatCard
          label="Already expired"
          value={expired.length}
          icon={AlertTriangle}
          tone="red"
          note="Review and remove from sale"
        />
        <StatCard
          label="Batches tracked"
          value={batches.length}
          icon={Package}
          tone="blue"
          note="With expiry dates"
        />
        <StatCard
          label="No expiry recorded"
          value={
            products.filter((p) => (p.batches || []).some((b) => !b.expiry))
              .length
          }
          icon={CircleHelp}
          tone="purple"
          note="Equipment or untracked batches"
        />
      </div>
      <div className="panel table-panel">
        <div className="panel-heading table-panel-heading">
          <div>
            <h3>Expiry calendar</h3>
            <p>Sorted by the nearest expiry date first</p>
          </div>
          <Badge tone="purple">Alert window: {data.shop.expiryDays} days</Badge>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>PRODUCT</th>
                <th>CATEGORY</th>
                <th>BATCH QUANTITY</th>
                <th>EXPIRY DATE</th>
                <th>TIME LEFT</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {[...batches]
                .sort((a, b) => a.days - b.days)
                .map((b) => (
                  <tr key={b.id}>
                    <td>
                      <b>{b.product}</b>
                    </td>
                    <td>{b.category}</td>
                    <td>{b.qty}</td>
                    <td>{shortDate(b.expiry)}</td>
                    <td>
                      {b.days < 0
                        ? `${Math.abs(b.days)} days ago`
                        : b.days === 0
                          ? "Today"
                          : `${b.days} days`}
                    </td>
                    <td>
                      {b.days < 0 ? (
                        <Badge tone="red">Expired</Badge>
                      ) : b.days <= 30 ? (
                        <Badge tone="orange">Urgent</Badge>
                      ) : b.days <= 90 ? (
                        <Badge tone="purple">Expiring soon</Badge>
                      ) : (
                        <Badge tone="green">Good</Badge>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {!batches.length && (
            <EmptyState
              icon={CalendarClock}
              title="No expiry dates recorded"
              description="Add expiry dates when receiving products to track batches here."
              action={
                <Button onClick={() => openModal("purchase")}>
                  Record stock with expiry
                </Button>
              }
            />
          )}
        </div>
      </div>
    </>
  );

  const renderDebts = () => (
    <>
      <SectionHeading
        eyebrow="CUSTOMER ACCOUNTS"
        title="Debt tracking"
        description="Keep customer balances, repayments and due amounts organised."
        action={
          isFinance ? (
            <Button onClick={() => openModal("debt")} icon={Plus}>
              Add debt record
            </Button>
          ) : null
        }
      />
      <div className="stat-grid compact-stats">
        <StatCard
          label="Outstanding balance"
          value={money(debtTotal)}
          icon={HandCoins}
          tone="orange"
          note="Total still owed"
        />
        <StatCard
          label="Customers owing"
          value={totalReceivable}
          icon={Users}
          tone="blue"
          note="With unpaid balances"
        />
        <StatCard
          label="Total recorded credit"
          value={money(data.debts.reduce((s, d) => s + d.amount, 0))}
          icon={Wallet}
          tone="purple"
          note="All debt entries"
        />
        <StatCard
          label="Payments received"
          value={money(data.debts.reduce((s, d) => s + d.paid, 0))}
          icon={CheckCircle2}
          tone="green"
          note="Repayments recorded"
        />
      </div>
      <div className="panel table-panel">
        <div className="panel-heading table-panel-heading">
          <div>
            <h3>Customer balances</h3>
            <p>Outstanding amounts and repayment progress</p>
          </div>
          <Button variant="secondary" icon={Download} onClick={exportDebts}>
            Export
          </Button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>CUSTOMER</th>
                <th>DESCRIPTION</th>
                <th>DATE</th>
                <th>AMOUNT</th>
                <th>PAID</th>
                <th>BALANCE</th>
                <th>STATUS</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.debts.map((d) => {
                const balance = Math.max(0, d.amount - d.paid);
                return (
                  <tr key={d.id}>
                    <td>
                      <div className="customer-cell">
                        <span className="avatar small-avatar">
                          {d.customer
                            .split(" ")
                            .map((x) => x[0])
                            .slice(0, 2)
                            .join("")}
                        </span>
                        <span>
                          <b>{d.customer}</b>
                          <small>{d.phone || "No phone number"}</small>
                        </span>
                      </div>
                    </td>
                    <td>{d.description}</td>
                    <td>{shortDate(d.date)}</td>
                    <td>{money(d.amount)}</td>
                    <td>{money(d.paid)}</td>
                    <td>
                      <b>{money(balance)}</b>
                    </td>
                    <td>
                      {balance === 0 ? (
                        <Badge tone="green">Settled</Badge>
                      ) : (
                        <Badge tone="orange">Outstanding</Badge>
                      )}
                    </td>
                    <td>
                      {isFinance && balance > 0 && (
                        <button
                          className="text-link"
                          onClick={() => openModal("repayment", d)}
                        >
                          Add payment
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!data.debts.length && (
            <EmptyState
              icon={HandCoins}
              title="No debt records"
              description="Credit sales and customer balances will appear here."
            />
          )}
        </div>
      </div>
    </>
  );

  const renderReports = () => (
    <>
      <SectionHeading
        eyebrow="BUSINESS PERFORMANCE"
        title="Reports & insights"
        description="Understand sales, costs and profitability across your shop."
        action={
          <Button variant="secondary" icon={Download} onClick={exportSales}>
            Export sales data
          </Button>
        }
      />
      <div className="stat-grid compact-stats">
        <StatCard
          label="Revenue recorded"
          value={money(data.sales.reduce((s, x) => s + x.total, 0))}
          icon={Wallet}
          tone="green"
          note="All recorded sales"
        />
        <StatCard
          label="Gross profit"
          value={money(data.sales.reduce((s, x) => s + x.profit, 0))}
          icon={TrendingUp}
          tone="purple"
          note="Before operating expenses"
        />
        <StatCard
          label="Operating expenses"
          value={money(data.expenses.reduce((s, x) => s + x.amount, 0))}
          icon={TrendingDown}
          tone="orange"
          note="Recorded shop expenses"
        />
        <StatCard
          label="Net operating profit"
          value={money(
            data.sales.reduce((s, x) => s + x.profit, 0) -
              data.expenses.reduce((s, x) => s + x.amount, 0),
          )}
          icon={CircleDollarSign}
          tone="blue"
          note="Gross profit less expenses"
        />
      </div>
      <div className="dashboard-grid reports-grid">
        <div className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h3>Revenue & profit trend</h3>
              <p>Daily performance for the last 7 days</p>
            </div>
          </div>
          <div className="chart-area tall-chart">
            <Suspense fallback={null}>
              <ReportsRevenueChart salesLast7={salesLast7} money={money} />
            </Suspense>
          </div>
        </div>
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Stock by category</h3>
              <p>Unit distribution across products</p>
            </div>
          </div>
          <div className="pie-wrap">
            <Suspense fallback={null}>
              <ReportsCategoryChart categoryData={categoryData} />
            </Suspense>
          </div>
          <div className="category-legend">
            {categoryData.map((c, i) => (
              <span key={c.name}>
                <i
                  style={{
                    background: [
                      "#20a477",
                      "#77b7e5",
                      "#edbd65",
                      "#a48ce0",
                      "#e78da6",
                    ][i % 5],
                  }}
                />
                {c.name}
                <b>{c.value}</b>
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h3>Operating expenses</h3>
            <p>Expenses included in net profit calculations</p>
          </div>
          <Button onClick={() => openModal("expense")} icon={Plus}>
            Add expense
          </Button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>DATE</th>
                <th>CATEGORY</th>
                <th>DESCRIPTION</th>
                <th>AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              {data.expenses.map((e) => (
                <tr key={e.id}>
                  <td>{shortDate(e.date)}</td>
                  <td>{e.category}</td>
                  <td>{e.note}</td>
                  <td>
                    <b>{money(e.amount)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  const renderTeam = () => (
    <>
      <SectionHeading
        eyebrow="ACCESS & PERMISSIONS"
        title="Team members"
        description="Manage who can access your shop workspace and financial information."
        action={
          <Button onClick={() => openModal("team")} icon={Plus}>
            Add team member
          </Button>
        }
      />
      <div className="info-banner">
        <ShieldCheck size={20} />
        <div>
          <b>Financial information stays protected</b>
          <p>
            Only the owner and trusted manager role can access profit reports.
            Staff can record daily shop activities without viewing
            profitability.
          </p>
        </div>
      </div>
      <div className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h3>People with access</h3>
            <p>{data.team.length} registered team members</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>TEAM MEMBER</th>
                <th>EMAIL</th>
                <th>ROLE</th>
                <th>STATUS</th>
                <th>ACCESS</th>
              </tr>
            </thead>
            <tbody>
              {data.team.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="customer-cell">
                      <span className="avatar">
                        {u.name
                          .split(" ")
                          .map((x) => x[0])
                          .slice(0, 2)
                          .join("")}
                      </span>
                      <b>{u.name}</b>
                    </div>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <Badge
                      tone={
                        u.role === "Owner"
                          ? "purple"
                          : u.role === "Trusted manager"
                            ? "blue"
                            : "gray"
                      }
                    >
                      {u.role}
                    </Badge>
                  </td>
                  <td>
                    <Badge tone={u.status === "Active" ? "green" : "red"}>
                      {u.status}
                    </Badge>
                  </td>
                  <td>
                    {u.role === "Owner" || u.role === "Trusted manager" ? (
                      <span className="access-good"><ShieldCheck size={14} /> Financial access</span>
                    ) : (
                      <span className="muted-small">Operational access</span>
                    )}
                    {u.role !== "Owner" && (
                      <Button size="sm" variant="secondary" onClick={() => handleRemoveTeamMember(u)}>Remove</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  const renderSettings = () => (
    <>
      <SectionHeading
        eyebrow="WORKSPACE PREFERENCES"
        title="Settings"
        description="Customise your shop profile, alerts and data preferences."
      />
      <div className="settings-grid">
        <div className="panel settings-panel">
          <div className="panel-heading">
            <div>
              <h3>Shop profile</h3>
              <p>Basic information about your business</p>
            </div>
          </div>
          <div className="settings-form">
            <Field label="Shop name">
              <input
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
              />
            </Field>
            <Field label="Location">
              <input
                value={data.shop.location}
                onChange={(e) =>
                  update({ shop: { ...data.shop, location: e.target.value } })
                }
              />
            </Field>
            <Button
              onClick={() => {
                update({ shop: { ...data.shop, name: shopName } });
                setNotice("Shop profile saved");
              }}
            >
              Save changes
            </Button>
          </div>
        </div>
        <div className="panel settings-panel">
          <div className="panel-heading">
            <div>
              <h3>Stock alerts</h3>
              <p>Set when the app should notify you</p>
            </div>
          </div>
          <div className="settings-form">
            <Field label="Default low-stock threshold">
              <input
                type="number"
                min="1"
                value={lowStock}
                onChange={(e) => setLowStock(e.target.value)}
              />
            </Field>
            <Field label="Expiry warning window (days)">
              <select
                value={expiryDays}
                onChange={(e) => setExpiryDays(e.target.value)}
              >
                <option value="30">30 days</option>
                <option value="60">60 days</option>
                <option value="90">90 days</option>
                <option value="120">120 days</option>
                <option value="180">180 days</option>
              </select>
            </Field>
            <Button
              onClick={() => {
                update({
                  shop: {
                    ...data.shop,
                    lowStock: Number(lowStock),
                    expiryDays: Number(expiryDays),
                  },
                });
                setNotice("Alert preferences saved");
              }}
            >
              Save preferences
            </Button>
          </div>
        </div>
        <div className="panel settings-panel">
          <div className="panel-heading">
            <div>
              <h3>Data & backup</h3>
              <p>Download a copy of the information saved in this browser</p>
            </div>
          </div>
          <div className="settings-form">
            <div className="backup-row">
              <span className="backup-icon">
                <Download size={19} />
              </span>
              <div>
                <b>Export inventory</b>
                <small>Download product and stock information as CSV</small>
              </div>
              <Button variant="secondary" size="sm" onClick={exportProducts}>
                Export
              </Button>
            </div>
            <div className="backup-row">
              <span className="backup-icon">
                <ClipboardList size={19} />
              </span>
              <div>
                <b>Export sales</b>
                <small>Download daily sales records as CSV</small>
              </div>
              <Button variant="secondary" size="sm" onClick={exportSales}>
                Export
              </Button>
            </div>
            <div className="backup-row">
              <span className="backup-icon">
                <HandCoins size={19} />
              </span>
              <div>
                <b>Export customer balances</b>
                <small>Download debt and repayment records</small>
              </div>
              <Button variant="secondary" size="sm" onClick={exportDebts}>
                Export
              </Button>
            </div>
          </div>
        </div>
        <div className="panel settings-panel">
          <div className="panel-heading">
            <div>
              <h3>About this workspace</h3>
              <p>Application information</p>
            </div>
          </div>
          <div className="about-list">
            <div>
              <span>Application</span>
              <b>StockNest</b>
            </div>
            <div>
              <span>Storage mode</span>
              <b>Local browser storage</b>
            </div>
            <div>
              <span>Connection</span>
              <b>{online ? "Online" : "Offline"}</b>
            </div>
            <div>
              <span>Current access</span>
              <b>{role}</b>
            </div>
          </div>
        </div>
      </div>
    </>
  );

  const pageMap = {
    Dashboard: renderDashboard,
    Products: renderProducts,
    Inventory: renderInventory,
    "Daily sales": renderSales,
    Purchases: renderPurchases,
    "Expiry alerts": renderExpiry,
    Debts: renderDebts,
    Reports: renderReports,
    Team: renderTeam,
    Settings: renderSettings,
  };
  const restrictedFinancePages = ["Debts", "Reports"];
  const restrictedOwnerPages = ["Team", "Settings"];
  const pageAllowed =
    (!restrictedFinancePages.includes(active) || isFinance) &&
    (!restrictedOwnerPages.includes(active) || isOwner);
  const pageContent = pageAllowed
    ? (pageMap[active] || renderDashboard)
    : renderDashboard;

  if (authLoading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#f8fafc",
          color: "#475569",
          fontFamily: "Inter,system-ui,sans-serif",
        }}
      >
        Checking your StockNest session…
      </div>
    );
  }

  if (!session) {
    return (
      <LoginScreen
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        onSubmit={handleLogin}
        error={authError}
        submitting={authSubmitting}
      />
    );
  }

  if (session && passwordSetupRequired) {
    return (
      <SetPasswordScreen
        password={newPassword}
        setPassword={setNewPassword}
        confirmPassword={confirmNewPassword}
        setConfirmPassword={setConfirmNewPassword}
        onSubmit={handleSetInitialPassword}
        error={authError}
        submitting={authSubmitting}
      />
    );
  }

  if (role === "platform_admin") {
    return (
      <Suspense
        fallback={
          <div
            style={{
              minHeight: "100vh",
              display: "grid",
              placeItems: "center",
              background: "#f8fafc",
              color: "#475569",
              fontFamily: "Inter,system-ui,sans-serif",
            }}
          >
            Loading Platform Admin…
          </div>
        }
      >
        <PlatformAdminScreen
          currentUser={currentUser}
          onSignOut={handleLogout}
        />
      </Suspense>
    );
  }

  if (role === "no_access") {
    return (
      <div
        className="login-access-error"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          background: "#f8fafc",
          fontFamily: "Inter,system-ui,sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 460,
            padding: 28,
            border: "1px solid #e2e8f0",
            borderRadius: 18,
            background: "#fff",
            textAlign: "center",
            boxShadow: "0 18px 50px rgba(15,23,42,.08)",
          }}
        >
          <h2 style={{ marginTop: 0, color: "#17211b" }}>
            Business access required
          </h2>
          <p style={{ color: "#64748b", lineHeight: 1.6 }}>
            {authError ||
              "This account does not currently have an active StockNest business membership."}
          </p>
          <Button onClick={handleLogout}>Sign out</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark">
            <Leaf size={22} />
          </span>
          <span>
            <b>stocknest</b>
            <small>SHOP MANAGEMENT</small>
          </span>
          <button
            className="sidebar-close"
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} />
          </button>
        </div>
        <div className="shop-switch">
          <span className="shop-avatar">
            {(data.shop.name || shopName || "Shop")
              .split(" ")
              .map((part) => part[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </span>
          <span>
            <b>{data.shop.name}</b>
            <small>{data.shop.location}</small>
          </span>
          <ChevronDown size={15} />
        </div>
        <nav className="side-nav">
          {NAV.map((group) => {
            const visibleItems = group.items.filter(([, , access]) =>
              access === "owner"
                ? isOwner
                : access === "finance"
                  ? isFinance
                  : true,
            );
            if (!visibleItems.length) return null;
            return (
            <div className="nav-group" key={group.group}>
              <div className="nav-label">{group.group}</div>
              {visibleItems.map(([name, Icon]) => (
                  <button
                    key={name}
                    className={`nav-item ${active === name ? "active" : ""}`}
                    onClick={() => setPage(name)}
                  >
                    <Icon size={18} />
                    <span>{name}</span>
                    {name === "Expiry alerts" &&
                      expiring.length + expired.length > 0 && (
                        <em>{expiring.length + expired.length}</em>
                      )}
                  </button>
                ))}
            </div>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="support-card">
            <span className="support-spark">
              <Sparkles size={16} />
            </span>
            <b>Need a hand?</b>
            <p>Find tips to get more from your shop workspace.</p>
            <button onClick={() => setNotice("Help centre is coming soon")}>
              Visit help centre <ArrowRight size={13} />
            </button>
          </div>
          <div className="profile-mini">
            <span className="avatar profile-avatar">
              {currentUser
                .split(" ")
                .map((x) => x[0])
                .slice(0, 2)
                .join("")}
            </span>
            <span>
              <b>{currentUser}</b>
              <small>{role}</small>
            </span>
            <button
              className="icon-button mini-more"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
      {mobileOpen && (
        <div className="mobile-scrim" onClick={() => setMobileOpen(false)} />
      )}
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu icon-button"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={21} />
            </button>
            <div className="breadcrumb">
              Workspace <ChevronRight size={14} />
              <b>{active}</b>
            </div>
          </div>
          <div className="topbar-right">
            <div className={`connection-pill ${online ? "" : "offline"}`}>
              {online ? <Wifi size={14} /> : <WifiOff size={14} />}
              <span>{online ? "Online" : "Offline"}</span>
            </div>
            <div className="role-picker">
              <span>Access level</span>
              <strong>{role}</strong>
            </div>
            <button
              className="notification-button"
              onClick={() => setPage("Expiry alerts")}
            >
              <Bell size={18} />
              {lowProducts.length + expiring.length + expired.length > 0 && (
                <i />
              )}
            </button>
            <span className="top-avatar">
              {currentUser
                .split(" ")
                .map((part) => part[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </span>
          </div>
        </header>
        <div className="page-wrap">{pageContent()}</div>
        <footer className="app-footer">
          <span>© 2026 StockNest</span>
          <span>
            <span className="footer-dot" /> Your shop, in one place
          </span>
          <span>Saved on this device</span>
        </footer>
      </main>
      {notice && (
        <div className="toast">
          <CheckCircle2 size={17} />
          {notice}
          <button onClick={() => setNotice("")}>
            <X size={14} />
          </button>
        </div>
      )}
      {renderProductDetails()}
      {modal && (
        <Suspense fallback={null}>
          <AppModal
            modal={modal}
            products={products}
            onClose={closeModal}
            onSaveProduct={saveProduct}
            onSaveSale={saveSale}
            onSavePurchase={savePurchase}
            onSaveDebtPayment={saveDebtPayment}
            onSaveDebt={saveDebt}
            onSaveExpense={saveExpense}
            onSaveAdjustment={saveAdjustment}
            onAddTeam={addTeamMember}
            onNotice={setNotice}
            onUpdate={update}
            data={data}
            ownerId={session?.user?.id}
            businessId={currentBusinessId}
          />
        </Suspense>
      )}
    </div>
  );
}
