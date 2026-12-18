import React, { useState, useEffect } from "react";
import * as Icons from "lucide-react";
import { supabase } from "../lib/supabase";
import {
  Badge,
  Button,
  SectionHeading,
  StatCard,
  EmptyState,
  Modal,
  Field,
} from "../components/UI";
import { money, today, csvDownload } from "../utils/appData";
const {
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
} = Icons;

const businessInputStyle = {
  width: "100%",
  boxSizing: "border-box",
  border: "1px solid #d6e0d9",
  borderRadius: 9,
  padding: "11px 12px",
  fontSize: 13,
  color: "#17211b",
  background: "#fff",
  outlineColor: "#168653",
};

const PLATFORM_WORKSPACE_VERSION = 1;

function readPlatformWorkspace(userKey) {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(
      `stocknest:platform-workspace:v${PLATFORM_WORKSPACE_VERSION}:${userKey}`,
    );
    return raw ? JSON.parse(raw) : {};
  } catch (error) {
    console.warn("Unable to restore Platform Admin workspace:", error);
    return {};
  }
}

function PlatformAdminScreen({ currentUser, onSignOut }) {
  const workspaceUserKey = String(currentUser || "platform-admin")
    .trim()
    .toLowerCase();
  const [restoredWorkspace] = useState(() =>
    readPlatformWorkspace(workspaceUserKey),
  );
  const [activeSection, setActiveSection] = useState(
    () => restoredWorkspace.activeSection || "Overview",
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [businesses, setBusinesses] = useState([]);
  const [businessesLoading, setBusinessesLoading] = useState(true);
  const [businessesError, setBusinessesError] = useState("");
  const [businessesRefreshing, setBusinessesRefreshing] = useState(false);
  const [showBusinessForm, setShowBusinessForm] = useState(() =>
    Boolean(restoredWorkspace.showBusinessForm),
  );
  const [businessCreating, setBusinessCreating] = useState(false);
  const [businessCreateError, setBusinessCreateError] = useState("");
  const [businessCreateSuccess, setBusinessCreateSuccess] = useState("");
  const [businessForm, setBusinessForm] = useState(() => ({
    name: "",
    slug: "",
    business_type: "general_retail",
    owner_name: "",
    owner_email: "",
    contact_email: "",
    contact_phone: "",
    address: "",
    branch_name: "Main Branch",
    branch_code: "MAIN",
    branch_address: "",
    branch_phone: "",
    ...(restoredWorkspace.businessForm || {}),
  }));
  const [selectedBusiness, setSelectedBusiness] = useState(
    () => restoredWorkspace.selectedBusiness || null,
  );
  const [businessBranches, setBusinessBranches] = useState([]);
  const [branchesLoading, setBranchesLoading] = useState(false);
  const [branchesError, setBranchesError] = useState("");
  const [branchSuccess, setBranchSuccess] = useState("");
  const [showBranchManager, setShowBranchManager] = useState(() =>
    Boolean(restoredWorkspace.showBranchManager),
  );
  const [branchCreating, setBranchCreating] = useState(false);
  const [branchForm, setBranchForm] = useState(() => ({
    name: "",
    code: "",
    address: "",
    phone: "",
    ...(restoredWorkspace.branchForm || {}),
  }));
  const [showOwnerInvite, setShowOwnerInvite] = useState(() =>
    Boolean(restoredWorkspace.showOwnerInvite),
  );
  const [ownerInviteBusiness, setOwnerInviteBusiness] = useState(
    () => restoredWorkspace.ownerInviteBusiness || null,
  );
  const [ownerInviteName, setOwnerInviteName] = useState(
    () => restoredWorkspace.ownerInviteName || "",
  );
  const [ownerInviteEmail, setOwnerInviteEmail] = useState(
    () => restoredWorkspace.ownerInviteEmail || "",
  );
  const [ownerInviteBranchId, setOwnerInviteBranchId] = useState(
    () => restoredWorkspace.ownerInviteBranchId || "",
  );
  const [ownerInviteLoading, setOwnerInviteLoading] = useState(false);
  const [ownerInviteError, setOwnerInviteError] = useState("");
  const [ownerInviteSuccess, setOwnerInviteSuccess] = useState("");

  const updateBusinessField = (field, value) => {
    setBusinessForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "name" && !current.slug) {
        next.slug = value
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
      }
      return next;
    });
  };

  const createBusiness = async (event) => {
    event.preventDefault();
    setBusinessCreating(true);
    setBusinessCreateError("");
    setBusinessCreateSuccess("");

    try {
      if (!businessForm.owner_name.trim() || !businessForm.owner_email.trim()) {
        throw new Error(
          "Enter the owner's name and email address to send the invitation.",
        );
      }

      const { data, error } = await supabase.functions.invoke(
        "onboard-business",
        {
          body: {
            businessName: businessForm.name.trim(),
            businessType: businessForm.business_type,
            ownerName: businessForm.owner_name.trim(),
            ownerEmail: businessForm.owner_email.trim().toLowerCase(),
            branchName: businessForm.branch_name.trim(),
            branchCode: businessForm.branch_code.trim().toUpperCase(),
          },
        },
      );

      if (error) throw error;
      if (data?.error) {
        throw new Error(data.error);
      }

      setBusinessCreateSuccess(
        `“${data.businessName || businessForm.name}” was created and an owner invitation was sent to ${businessForm.owner_email.trim()}.`,
      );
      setBusinessForm({
        name: "",
        slug: "",
        business_type: "general_retail",
        owner_name: "",
        owner_email: "",
        contact_email: "",
        contact_phone: "",
        address: "",
        branch_name: "Main Branch",
        branch_code: "MAIN",
        branch_address: "",
        branch_phone: "",
      });
      setShowBusinessForm(false);
      await loadBusinesses(true);
    } catch (error) {
      console.error("Unable to create StockNest business:", error);
      setBusinessCreateError(
        error.message ||
          "Unable to create this business. Please check the details and try again.",
      );
    } finally {
      setBusinessCreating(false);
    }
  };

  const openOwnerInvite = async (business) => {
    setOwnerInviteBusiness(business);
    setOwnerInviteName("");
    setOwnerInviteEmail("");
    setOwnerInviteBranchId("");
    setOwnerInviteError("");
    setOwnerInviteSuccess("");
    setShowOwnerInvite(true);

    try {
      const { data, error } = await supabase
        .from("branches")
        .select("id, name, is_primary, is_active")
        .eq("business_id", business.id)
        .eq("is_active", true)
        .order("is_primary", { ascending: false })
        .order("name", { ascending: true });

      if (error) throw error;
      const availableBranches = data || [];
      setBusinessBranches(availableBranches);
      const primaryBranch =
        availableBranches.find((branch) => branch.is_primary) ||
        availableBranches[0];
      setOwnerInviteBranchId(primaryBranch?.id || "");
      if (!primaryBranch) {
        setOwnerInviteError(
          "This business has no active branch. Add a branch before inviting its owner.",
        );
      }
    } catch (error) {
      setOwnerInviteError(
        error.message || "Unable to load this business's branches.",
      );
    }
  };

  const submitOwnerInvite = async (event) => {
    event.preventDefault();
    if (!ownerInviteBusiness?.id || !ownerInviteBranchId) {
      setOwnerInviteError("Select an active branch for this owner.");
      return;
    }

    setOwnerInviteLoading(true);
    setOwnerInviteError("");
    setOwnerInviteSuccess("");

    try {
      const { data, error } = await supabase.functions.invoke(
        "invite-business-owner",
        {
          body: {
            businessId: ownerInviteBusiness.id,
            branchId: ownerInviteBranchId,
            ownerName: ownerInviteName.trim(),
            ownerEmail: ownerInviteEmail.trim().toLowerCase(),
          },
        },
      );

      if (error) {
        let message =
          error.message || "The owner invitation could not be sent.";
        try {
          const details = await error.context?.json?.();
          if (details?.error) message = details.error;
        } catch {}
        throw new Error(message);
      }
      if (data?.error) throw new Error(data.error);

      setOwnerInviteSuccess(
        data?.message ||
          `Owner invitation processed for ${ownerInviteEmail.trim()}.`,
      );
    } catch (error) {
      console.error("Unable to invite business owner:", error);
      setOwnerInviteError(
        error.message || "Unable to invite this owner. Please try again.",
      );
    } finally {
      setOwnerInviteLoading(false);
    }
  };

  const loadBranches = async (businessId) => {
    if (!businessId) return;
    setBranchesLoading(true);
    setBranchesError("");
    try {
      const { data, error } = await supabase
        .from("branches")
        .select(
          "id, business_id, name, code, address, phone, is_primary, is_active, created_at",
        )
        .eq("business_id", businessId)
        .order("is_primary", { ascending: false })
        .order("name", { ascending: true });
      if (error) throw error;
      setBusinessBranches(data || []);
    } catch (error) {
      console.error("Unable to load business branches:", error);
      setBranchesError(
        error.message || "Unable to load branches. Please try again.",
      );
    } finally {
      setBranchesLoading(false);
    }
  };

  const openBranchManager = async (business) => {
    setSelectedBusiness(business);
    setBusinessBranches([]);
    setBranchForm({ name: "", code: "", address: "", phone: "" });
    setBranchSuccess("");
    setBranchesError("");
    setShowBranchManager(true);
    await loadBranches(business.id);
  };

  const createBranch = async (event) => {
    event.preventDefault();
    if (!selectedBusiness?.id) return;
    setBranchCreating(true);
    setBranchesError("");
    setBranchSuccess("");
    try {
      const { data, error } = await supabase
        .from("branches")
        .insert({
          business_id: selectedBusiness.id,
          name: branchForm.name.trim(),
          code: branchForm.code.trim().toUpperCase(),
          address: branchForm.address.trim() || null,
          phone: branchForm.phone.trim() || null,
          is_primary: false,
          is_active: true,
        })
        .select(
          "id, business_id, name, code, address, phone, is_primary, is_active, created_at",
        )
        .single();
      if (error) throw error;
      setBranchSuccess(
        `Branch “${data.name}” was added to ${selectedBusiness.name}.`,
      );
      setBranchForm({ name: "", code: "", address: "", phone: "" });
      await loadBranches(selectedBusiness.id);
      await loadBusinesses(true);
    } catch (error) {
      console.error("Unable to create business branch:", error);
      setBranchesError(
        error.message ||
          "Unable to create this branch. Check that its code is unique within this business.",
      );
    } finally {
      setBranchCreating(false);
    }
  };

  const loadBusinesses = async (isRefresh = false) => {
    if (isRefresh) setBusinessesRefreshing(true);
    else setBusinessesLoading(true);
    setBusinessesError("");

    try {
      const { data, error } = await supabase
        .from("businesses")
        .select(
          "id, name, slug, business_type, status, currency_code, contact_email, contact_phone, created_at, branches(count)",
        )
        .order("created_at", { ascending: false });

      if (error) throw error;
      setBusinesses(data || []);
    } catch (error) {
      console.error("Unable to load StockNest businesses:", error);
      setBusinessesError(
        error.message || "Unable to load businesses. Please try again.",
      );
    } finally {
      setBusinessesLoading(false);
      setBusinessesRefreshing(false);
    }
  };

  // Persist the Platform Admin's workspace locally. This stores navigation,
  // open modal state and unfinished form values, never credentials or tokens.
  useEffect(() => {
    const workspace = {
      activeSection,
      showBusinessForm,
      businessForm,
      selectedBusiness,
      showBranchManager,
      branchForm,
      showOwnerInvite,
      ownerInviteBusiness,
      ownerInviteName,
      ownerInviteEmail,
      ownerInviteBranchId,
      savedAt: new Date().toISOString(),
    };

    try {
      window.localStorage.setItem(
        `stocknest:platform-workspace:v${PLATFORM_WORKSPACE_VERSION}:${workspaceUserKey}`,
        JSON.stringify(workspace),
      );
    } catch (error) {
      console.error("Unable to save Platform Admin workspace:", error);
    }
  }, [
    workspaceUserKey,
    activeSection,
    showBusinessForm,
    businessForm,
    selectedBusiness,
    showBranchManager,
    branchForm,
    showOwnerInvite,
    ownerInviteBusiness,
    ownerInviteName,
    ownerInviteEmail,
    ownerInviteBranchId,
  ]);

  useEffect(() => {
    loadBusinesses();
  }, []);

  // If an owner-invitation modal was open when the page was refreshed,
  // reload its branch options but do not submit or resend the invitation.
  useEffect(() => {
    if (!showOwnerInvite || !ownerInviteBusiness?.id) return;

    let cancelled = false;
    const restoreInviteBranches = async () => {
      try {
        const { data, error } = await supabase
          .from("branches")
          .select("id, name, is_primary, is_active")
          .eq("business_id", ownerInviteBusiness.id)
          .eq("is_active", true)
          .order("is_primary", { ascending: false })
          .order("name", { ascending: true });

        if (error) throw error;
        if (cancelled) return;

        const available = data || [];
        setBusinessBranches(available);
        const savedBranchStillValid = available.some(
          (branch) => branch.id === ownerInviteBranchId,
        );
        if (!savedBranchStillValid) {
          const primary =
            available.find((branch) => branch.is_primary) || available[0];
          setOwnerInviteBranchId(primary?.id || "");
        }
        if (!available.length) {
          setOwnerInviteError(
            "This business has no active branch. Add a branch before inviting its owner.",
          );
        }
      } catch (error) {
        if (!cancelled) {
          setOwnerInviteError(
            error.message || "Unable to reload this business's branches.",
          );
        }
      }
    };

    restoreInviteBranches();
    return () => {
      cancelled = true;
    };
  }, [showOwnerInvite, ownerInviteBusiness?.id]);

  const sections = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Businesses", icon: ShoppingBag },
    { name: "Subscriptions", icon: CreditCard },
    { name: "Platform users", icon: Users },
    { name: "Settings", icon: Settings },
  ];

  const descriptions = {
    Businesses:
      "Create and manage customer businesses, their branches and account access.",
    Subscriptions:
      "Manage monthly and annual plans, renewals and account status.",
    "Platform users": "Manage authorised StockNest platform administrators.",
    Settings:
      "Configure platform-wide preferences and administration settings.",
  };

  return (
    <div className={`platform-admin-shell${mobileMenuOpen ? " menu-open" : ""}`}>
      <style>{`
        .platform-admin-shell{min-height:100vh;background:#f5f7f6;color:#17211b;font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;overflow-x:hidden}
        .platform-admin-sidebar{position:fixed;inset:0 auto 0 0;width:250px;background:#14251d;color:#fff;padding:22px;box-sizing:border-box;display:flex;flex-direction:column;z-index:60;overflow-y:auto;transition:transform .24s ease}
        .platform-admin-main{margin-left:250px;min-height:100vh;padding:34px clamp(20px,4vw,54px);min-width:0;box-sizing:border-box}
        .platform-admin-header{display:flex;align-items:flex-start;justify-content:space-between;gap:20px;margin-bottom:32px}
        .platform-admin-mobilebar{display:none}
        .platform-admin-scrim{display:none}
        .platform-admin-stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(205px,1fr));gap:16px;margin-bottom:22px}
        .platform-admin-shell button{touch-action:manipulation}
        @media(max-width:760px){
          .platform-admin-sidebar{width:min(86vw,320px);padding:20px 18px;transform:translateX(-105%);box-shadow:18px 0 45px rgba(0,0,0,.18)}
          .platform-admin-shell.menu-open .platform-admin-sidebar{transform:translateX(0)}
          .platform-admin-scrim{display:block;position:fixed;inset:0;background:rgba(8,25,18,.58);border:0;padding:0;z-index:55;opacity:0;pointer-events:none;transition:opacity .2s ease}
          .platform-admin-shell.menu-open .platform-admin-scrim{opacity:1;pointer-events:auto}
          .platform-admin-main{margin-left:0;padding:0 16px 28px;width:100%;}
          .platform-admin-mobilebar{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:62px;margin:0 -16px 22px;padding:0 16px;background:#fff;border-bottom:1px solid #e8eee9;position:sticky;top:0;z-index:40}
          .platform-admin-mobilebar button{width:40px;height:40px;border:1px solid #e5ece6;border-radius:11px;background:#fff;color:#244b38;display:grid;place-items:center}
          .platform-admin-mobilebar strong{font-size:14px;color:#20372e}
          .platform-admin-mobilebar span{font-size:10px;color:#168653;font-weight:800;letter-spacing:.7px}
          .platform-admin-header{flex-direction:column;gap:13px;margin-bottom:20px}
          .platform-admin-header>span{align-self:flex-start}
          .platform-admin-main [style*="minWidth: 760"]{min-width:640px!important}
          .platform-admin-header h1{font-size:25px!important;line-height:1.15}
          .platform-admin-header p{font-size:12px!important;line-height:1.5;max-width:560px}
          .platform-admin-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px;margin-bottom:14px}
          .platform-admin-stat-grid>div{padding:15px!important;min-width:0}
          .platform-admin-stat-grid>div b{font-size:17px!important;overflow-wrap:anywhere}
          .platform-admin-main section{max-width:100%;min-width:0}
        }
        @media(max-width:390px){.platform-admin-main{padding-left:12px;padding-right:12px}.platform-admin-mobilebar{margin-left:-12px;margin-right:-12px;padding-left:12px;padding-right:12px}.platform-admin-stat-grid{gap:8px}.platform-admin-stat-grid>div{padding:12px!important}}
      `}</style>
      <button className="platform-admin-scrim" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} />
      <aside className="platform-admin-sidebar">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 11,
            padding: "5px 3px 30px",
          }}
        >
          <span
            style={{
              width: 40,
              height: 40,
              borderRadius: 13,
              background: "#1e9b68",
              display: "grid",
              placeItems: "center",
            }}
          >
            <Leaf size={21} />
          </span>
          <span>
            <b
              style={{ display: "block", fontSize: 21, letterSpacing: "-.7px" }}
            >
              stocknest
            </b>
            <small
              style={{
                color: "#9bb6a8",
                fontSize: 9,
                letterSpacing: 1.4,
                fontWeight: 800,
              }}
            >
              PLATFORM CONSOLE
            </small>
          </span>
        </div>
        <div
          style={{
            color: "#87a394",
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: 1.3,
            padding: "0 10px 12px",
          }}
        >
          ADMINISTRATION
        </div>
        <nav style={{ display: "grid", gap: 6 }}>
          {sections.map(({ name, icon: Icon }) => (
            <button
              key={name}
              onClick={() => { setActiveSection(name); setMobileMenuOpen(false); }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                border: 0,
                borderRadius: 10,
                padding: "12px 11px",
                textAlign: "left",
                background: activeSection === name ? "#244b38" : "transparent",
                color: activeSection === name ? "#fff" : "#c0d0c7",
                cursor: "pointer",
                fontSize: 13,
                fontWeight: activeSection === name ? 700 : 500,
              }}
            >
              <Icon size={17} />
              {name}
            </button>
          ))}
        </nav>
        <div
          style={{
            marginTop: "auto",
            borderTop: "1px solid #315043",
            paddingTop: 17,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 50,
              display: "grid",
              placeItems: "center",
              background: "#315b45",
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            {(currentUser || "Admin")
              .split(" ")
              .map((x) => x[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </span>
          <span style={{ minWidth: 0, flex: 1 }}>
            <b
              style={{
                display: "block",
                fontSize: 12,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {currentUser}
            </b>
            <small style={{ color: "#9bb6a8", fontSize: 10 }}>
              Platform Admin
            </small>
          </span>
          <button
            onClick={onSignOut}
            title="Sign out"
            aria-label="Sign out"
            style={{
              border: 0,
              background: "transparent",
              color: "#c0d0c7",
              cursor: "pointer",
              padding: 5,
            }}
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <main className="platform-admin-main">
        <div className="platform-admin-mobilebar">
          <button onClick={() => setMobileMenuOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
          <strong>stocknest</strong>
          <span>PLATFORM ADMIN</span>
        </div>
        <header className="platform-admin-header"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
            marginBottom: 32,
          }}
        >
          <div>
            <div
              style={{
                color: "#168653",
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: 1.3,
                marginBottom: 8,
              }}
            >
              STOCKNEST ADMINISTRATION
            </div>
            <h1 style={{ margin: 0, fontSize: 29, letterSpacing: "-1px" }}>
              {activeSection === "Overview"
                ? "Platform overview"
                : activeSection}
            </h1>
            <p style={{ margin: "8px 0 0", color: "#718078", fontSize: 13 }}>
              {activeSection === "Overview"
                ? "Manage the StockNest service and its customer businesses."
                : descriptions[activeSection]}
            </p>
          </div>
          <span
            style={{
              background: "#e5f5eb",
              color: "#167747",
              borderRadius: 30,
              padding: "8px 12px",
              fontSize: 11,
              fontWeight: 800,
              whiteSpace: "nowrap",
            }}
          >
            PLATFORM ADMIN
          </span>
        </header>
        {activeSection === "Overview" ? (
          <>
            <div
              className="platform-admin-stat-grid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(205px,1fr))",
                gap: 16,
                marginBottom: 22,
              }}
            >
              {[
                [
                  "Customer businesses",
                  businessesLoading ? "Loading…" : String(businesses.length),
                  "From Supabase",
                ],
                [
                  "Active subscriptions",
                  "Next phase",
                  "Subscription integration pending",
                ],
                [
                  "Branches",
                  businessesLoading
                    ? "Loading…"
                    : String(
                        businesses.reduce(
                          (sum, item) =>
                            sum + Number(item.branches?.[0]?.count || 0),
                          0,
                        ),
                      ),
                  "From Supabase",
                ],
                [
                  "Platform users",
                  "Next phase",
                  "Platform-user integration pending",
                ],
              ].map(([label, value, note]) => (
                <div
                  key={label}
                  style={{
                    background: "#fff",
                    border: "1px solid #e6ece8",
                    borderRadius: 15,
                    padding: 20,
                  }}
                >
                  <div
                    style={{ color: "#718078", fontSize: 12, marginBottom: 17 }}
                  >
                    {label}
                  </div>
                  <b style={{ fontSize: 19 }}>{value}</b>
                  <div style={{ color: "#9aa69f", fontSize: 11, marginTop: 8 }}>
                    {note}
                  </div>
                </div>
              ))}
            </div>
            <div
              style={{
                background: "#fff",
                border: "1px solid #e6ece8",
                borderRadius: 16,
                padding: 24,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  marginBottom: 10,
                }}
              >
                <ShieldCheck size={20} color="#168653" />
                <h2 style={{ margin: 0, fontSize: 17 }}>
                  Platform administration is connected
                </h2>
              </div>
              <p
                style={{
                  color: "#64746b",
                  fontSize: 13,
                  lineHeight: 1.7,
                  margin: "0 0 18px",
                }}
              >
                The Businesses module is now reading customer business and
                branch records from Supabase. Subscription and platform-user
                management will be connected separately.
              </p>
              <button
                onClick={() => { setActiveSection("Businesses"); setMobileMenuOpen(false); }}
                style={{
                  border: 0,
                  borderRadius: 9,
                  background: "#e8f4ed",
                  color: "#176b43",
                  padding: "10px 14px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Open businesses
              </button>
            </div>
          </>
        ) : activeSection === "Businesses" ? (
          <section
            style={{
              background: "#fff",
              border: "1px solid #e6ece8",
              borderRadius: 16,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
                padding: 22,
                borderBottom: "1px solid #edf1ee",
                flexWrap: "wrap",
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: 17 }}>Customer businesses</h2>
                <p
                  style={{ margin: "6px 0 0", color: "#7b8981", fontSize: 12 }}
                >
                  Create businesses and manage all their branches
                </p>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  flexWrap: "wrap",
                }}
              >
                <button
                  onClick={() => {
                    setBusinessCreateError("");
                    setBusinessCreateSuccess("");
                    setShowBusinessForm(true);
                  }}
                  style={{
                    border: 0,
                    borderRadius: 9,
                    background: "#168653",
                    color: "#fff",
                    padding: "10px 13px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                  }}
                >
                  <Plus size={14} />
                  Create business
                </button>
                <button
                  onClick={() => loadBusinesses(true)}
                  disabled={businessesRefreshing || businessesLoading}
                  style={{
                    border: "1px solid #dce7df",
                    borderRadius: 9,
                    background: "#fff",
                    color: "#315b45",
                    padding: "9px 12px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                  }}
                >
                  <RefreshCw size={14} />
                  {businessesRefreshing ? "Refreshing…" : "Refresh"}
                </button>
              </div>
            </div>
            {businessCreateSuccess && (
              <div
                role="status"
                style={{
                  margin: 20,
                  padding: 13,
                  borderRadius: 9,
                  background: "#eaf7ee",
                  color: "#176b43",
                  fontSize: 12,
                }}
              >
                {businessCreateSuccess}
              </div>
            )}
            {businessesError ? (
              <div
                role="alert"
                style={{
                  margin: 20,
                  padding: 16,
                  borderRadius: 10,
                  background: "#fff1f0",
                  color: "#a83228",
                  fontSize: 13,
                  lineHeight: 1.6,
                }}
              >
                <b>Could not load businesses.</b>
                <div style={{ marginTop: 5 }}>{businessesError}</div>
                <button
                  onClick={() => loadBusinesses(true)}
                  style={{
                    marginTop: 12,
                    border: 0,
                    borderRadius: 7,
                    background: "#a83228",
                    color: "#fff",
                    padding: "8px 11px",
                    cursor: "pointer",
                  }}
                >
                  Try again
                </button>
              </div>
            ) : businessesLoading ? (
              <div
                style={{
                  padding: 36,
                  textAlign: "center",
                  color: "#718078",
                  fontSize: 13,
                }}
              >
                Loading businesses from Supabase…
              </div>
            ) : businesses.length === 0 ? (
              <div style={{ padding: "48px 24px", textAlign: "center" }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    background: "#edf6f0",
                    color: "#168653",
                    display: "grid",
                    placeItems: "center",
                    margin: "0 auto 14px",
                  }}
                >
                  <ShoppingBag size={22} />
                </div>
                <h3 style={{ margin: "0 0 7px", fontSize: 16 }}>
                  No customer businesses yet
                </h3>
                <p style={{ margin: 0, color: "#7b8981", fontSize: 12 }}>
                  Your database connection is working. Customer businesses will
                  appear here after the creation workflow is added.
                </p>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    minWidth: 760,
                    textAlign: "left",
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        background: "#f8faf8",
                        color: "#718078",
                        fontSize: 10,
                        letterSpacing: ".7px",
                      }}
                    >
                      {[
                        "BUSINESS",
                        "TYPE",
                        "BRANCHES",
                        "STATUS",
                        "CONTACT",
                        "DATE CREATED",
                        "ACTIONS",
                      ].map((label) => (
                        <th
                          key={label}
                          style={{ padding: "13px 16px", fontWeight: 800 }}
                        >
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {businesses.map((business) => (
                      <tr
                        key={business.id}
                        style={{
                          borderTop: "1px solid #edf1ee",
                          fontSize: 12,
                          color: "#405047",
                        }}
                      >
                        <td style={{ padding: "15px 16px" }}>
                          <b
                            style={{
                              display: "block",
                              color: "#17211b",
                              fontSize: 13,
                            }}
                          >
                            {business.name}
                          </b>
                          <small style={{ color: "#8a9890" }}>
                            {business.slug}
                          </small>
                        </td>
                        <td
                          style={{
                            padding: "15px 16px",
                            textTransform: "capitalize",
                          }}
                        >
                          {String(business.business_type || "").replaceAll(
                            "_",
                            " ",
                          )}
                        </td>
                        <td style={{ padding: "15px 16px" }}>
                          {business.branches?.[0]?.count ?? 0}
                        </td>
                        <td style={{ padding: "15px 16px" }}>
                          <span
                            style={{
                              display: "inline-block",
                              borderRadius: 20,
                              padding: "5px 9px",
                              background:
                                business.status === "active"
                                  ? "#e7f5eb"
                                  : "#fff3df",
                              color:
                                business.status === "active"
                                  ? "#167747"
                                  : "#98651a",
                              fontSize: 10,
                              fontWeight: 800,
                              textTransform: "capitalize",
                            }}
                          >
                            {business.status}
                          </span>
                        </td>
                        <td style={{ padding: "15px 16px" }}>
                          {business.contact_email ||
                            business.contact_phone ||
                            "—"}
                        </td>
                        <td
                          style={{ padding: "15px 16px", whiteSpace: "nowrap" }}
                        >
                          {business.created_at
                            ? new Date(business.created_at).toLocaleDateString(
                                "en-NG",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                },
                              )
                            : "—"}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <div
                            style={{
                              display: "flex",
                              gap: 7,
                              flexWrap: "wrap",
                            }}
                          >
                            <button
                              onClick={() => openOwnerInvite(business)}
                              style={{
                                border: 0,
                                borderRadius: 8,
                                background: "#eaf7ee",
                                color: "#176b43",
                                padding: "8px 10px",
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                                whiteSpace: "nowrap",
                              }}
                            >
                              Invite owner
                            </button>
                            <button
                              onClick={() => openBranchManager(business)}
                              style={{
                                border: "1px solid #dce7df",
                                borderRadius: 8,
                                background: "#fff",
                                color: "#176b43",
                                padding: "8px 10px",
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                                whiteSpace: "nowrap",
                              }}
                            >
                              Manage branches
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div
              style={{
                padding: "12px 20px",
                borderTop: "1px solid #edf1ee",
                color: "#8a9890",
                fontSize: 11,
              }}
            >
              {businessesLoading
                ? "Retrieving records…"
                : `${businesses.length} business record${businesses.length === 1 ? "" : "s"} found`}
            </div>
          </section>
        ) : (
          <div
            style={{
              background: "#fff",
              border: "1px solid #e6ece8",
              borderRadius: 16,
              padding: 26,
            }}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: "#e5f5eb",
                color: "#168653",
                display: "grid",
                placeItems: "center",
                marginBottom: 15,
              }}
            >
              <Clock3 size={21} />
            </div>
            <h2 style={{ margin: "0 0 8px", fontSize: 18 }}>
              {activeSection} module
            </h2>
            <p
              style={{
                color: "#64746b",
                fontSize: 13,
                lineHeight: 1.7,
                maxWidth: 620,
                margin: 0,
              }}
            >
              {descriptions[activeSection]} This screen is a placeholder for
              now; no records can be created or changed until the secure
              Supabase operations are connected.
            </p>
            <span
              style={{
                display: "inline-block",
                marginTop: 18,
                borderRadius: 20,
                padding: "7px 10px",
                background: "#fff4df",
                color: "#9a6414",
                fontSize: 10,
                fontWeight: 800,
              }}
            >
              DATABASE INTEGRATION PENDING
            </span>
          </div>
        )}
        <footer style={{ marginTop: 35, color: "#9aa69f", fontSize: 11 }}>
          © 2026 StockNest · Platform administration
        </footer>
      </main>
      {showOwnerInvite && ownerInviteBusiness && (
        <div
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !ownerInviteLoading) {
              setShowOwnerInvite(false);
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1002,
            background: "rgba(15, 23, 18, .5)",
            display: "grid",
            placeItems: "center",
            padding: 18,
          }}
        >
          <form
            onSubmit={submitOwnerInvite}
            style={{
              width: "100%",
              maxWidth: 500,
              background: "#fff",
              borderRadius: 18,
              padding: 24,
              boxSizing: "border-box",
              boxShadow: "0 24px 80px rgba(0,0,0,.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                alignItems: "flex-start",
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: 21 }}>
                  Invite business owner
                </h2>
                <p
                  style={{
                    margin: "7px 0 18px",
                    color: "#718078",
                    fontSize: 12,
                  }}
                >
                  {ownerInviteBusiness.name}
                </p>
              </div>
              <button
                type="button"
                disabled={ownerInviteLoading}
                onClick={() => setShowOwnerInvite(false)}
                aria-label="Close owner invitation"
                style={{
                  border: 0,
                  background: "#f1f5f2",
                  borderRadius: 8,
                  padding: 8,
                  cursor: "pointer",
                }}
              >
                <X size={17} />
              </button>
            </div>

            {ownerInviteError && (
              <div
                role="alert"
                style={{
                  marginBottom: 14,
                  padding: 12,
                  borderRadius: 9,
                  background: "#fff1f0",
                  color: "#a83228",
                  fontSize: 12,
                  lineHeight: 1.5,
                }}
              >
                {ownerInviteError}
              </div>
            )}
            {ownerInviteSuccess && (
              <div
                role="status"
                style={{
                  marginBottom: 14,
                  padding: 12,
                  borderRadius: 9,
                  background: "#eaf7ee",
                  color: "#176b43",
                  fontSize: 12,
                  lineHeight: 1.5,
                }}
              >
                {ownerInviteSuccess}
              </div>
            )}

            <div style={{ display: "grid", gap: 13 }}>
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Owner full name *
                <input
                  required
                  maxLength={150}
                  value={ownerInviteName}
                  onChange={(e) => setOwnerInviteName(e.target.value)}
                  placeholder="e.g. Rashy"
                  style={businessInputStyle}
                />
              </label>
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Owner email address *
                <input
                  required
                  type="email"
                  value={ownerInviteEmail}
                  onChange={(e) => setOwnerInviteEmail(e.target.value)}
                  placeholder="owner@example.com"
                  style={businessInputStyle}
                />
              </label>
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Branch access *
                <select
                  required
                  value={ownerInviteBranchId}
                  onChange={(e) => setOwnerInviteBranchId(e.target.value)}
                  style={businessInputStyle}
                >
                  <option value="">Select a branch</option>
                  {businessBranches
                    .filter((branch) => branch.is_active)
                    .map((branch) => (
                      <option key={branch.id} value={branch.id}>
                        {branch.name}
                        {branch.is_primary ? " (Primary)" : ""}
                      </option>
                    ))}
                </select>
              </label>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 22,
                paddingTop: 16,
                borderTop: "1px solid #edf1ee",
              }}
            >
              <button
                type="button"
                disabled={ownerInviteLoading}
                onClick={() => setShowOwnerInvite(false)}
                style={{
                  border: "1px solid #dce7df",
                  borderRadius: 9,
                  background: "#fff",
                  color: "#315b45",
                  padding: "10px 15px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Close
              </button>
              <button
                type="submit"
                disabled={
                  ownerInviteLoading ||
                  !ownerInviteBranchId ||
                  !!ownerInviteSuccess
                }
                style={{
                  border: 0,
                  borderRadius: 9,
                  background: ownerInviteLoading ? "#86b99a" : "#168653",
                  color: "#fff",
                  padding: "10px 16px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: ownerInviteLoading ? "wait" : "pointer",
                }}
              >
                {ownerInviteLoading
                  ? "Sending invitation…"
                  : "Send owner invitation"}
              </button>
            </div>
          </form>
        </div>
      )}

      {showBranchManager && selectedBusiness && (
        <div
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !branchCreating)
              setShowBranchManager(false);
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1001,
            background: "rgba(15, 23, 18, .48)",
            display: "grid",
            placeItems: "center",
            padding: 18,
            overflowY: "auto",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 760,
              maxHeight: "92vh",
              overflowY: "auto",
              background: "#fff",
              borderRadius: 18,
              padding: 24,
              boxSizing: "border-box",
              boxShadow: "0 24px 80px rgba(0,0,0,.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 16,
                marginBottom: 18,
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: 21 }}>Manage branches</h2>
                <p
                  style={{ margin: "7px 0 0", color: "#718078", fontSize: 12 }}
                >
                  {selectedBusiness.name} · {businessBranches.length} branch
                  {businessBranches.length === 1 ? "" : "es"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBranchManager(false)}
                aria-label="Close branch manager"
                style={{
                  border: 0,
                  background: "#f1f5f2",
                  borderRadius: 8,
                  padding: 8,
                  cursor: "pointer",
                }}
              >
                <X size={17} />
              </button>
            </div>
            {branchSuccess && (
              <div
                role="status"
                style={{
                  marginBottom: 14,
                  padding: 12,
                  borderRadius: 9,
                  background: "#eaf7ee",
                  color: "#176b43",
                  fontSize: 12,
                }}
              >
                {branchSuccess}
              </div>
            )}
            {branchesError && (
              <div
                role="alert"
                style={{
                  marginBottom: 14,
                  padding: 12,
                  borderRadius: 9,
                  background: "#fff1f0",
                  color: "#a83228",
                  fontSize: 12,
                  lineHeight: 1.5,
                }}
              >
                {branchesError}
              </div>
            )}
            <h3 style={{ margin: "0 0 10px", fontSize: 14 }}>
              Existing branches
            </h3>
            {branchesLoading ? (
              <div
                style={{
                  padding: 20,
                  textAlign: "center",
                  color: "#718078",
                  fontSize: 12,
                }}
              >
                Loading branches…
              </div>
            ) : businessBranches.length === 0 ? (
              <div
                style={{
                  padding: 16,
                  border: "1px solid #edf1ee",
                  borderRadius: 10,
                  color: "#718078",
                  fontSize: 12,
                }}
              >
                No branches found for this business.
              </div>
            ) : (
              <div style={{ overflowX: "auto", marginBottom: 22 }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    minWidth: 540,
                    textAlign: "left",
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        color: "#718078",
                        fontSize: 10,
                        background: "#f8faf8",
                      }}
                    >
                      {["BRANCH", "CODE", "ADDRESS", "PHONE", "STATUS"].map(
                        (label) => (
                          <th key={label} style={{ padding: "11px 10px" }}>
                            {label}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {businessBranches.map((branch) => (
                      <tr
                        key={branch.id}
                        style={{
                          borderTop: "1px solid #edf1ee",
                          fontSize: 12,
                          color: "#405047",
                        }}
                      >
                        <td style={{ padding: "12px 10px" }}>
                          <b>{branch.name}</b>
                          {branch.is_primary && (
                            <small
                              style={{
                                display: "block",
                                color: "#168653",
                                marginTop: 3,
                              }}
                            >
                              Primary branch
                            </small>
                          )}
                        </td>
                        <td style={{ padding: "12px 10px" }}>{branch.code}</td>
                        <td style={{ padding: "12px 10px" }}>
                          {branch.address || "—"}
                        </td>
                        <td style={{ padding: "12px 10px" }}>
                          {branch.phone || "—"}
                        </td>
                        <td style={{ padding: "12px 10px" }}>
                          {branch.is_active ? "Active" : "Inactive"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <form
              onSubmit={createBranch}
              style={{ borderTop: "1px solid #edf1ee", paddingTop: 18 }}
            >
              <h3 style={{ margin: "0 0 12px", fontSize: 14 }}>
                Add another branch
              </h3>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
                  gap: 12,
                }}
              >
                <label
                  style={{
                    display: "grid",
                    gap: 6,
                    color: "#405047",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  Branch name *
                  <input
                    required
                    maxLength={120}
                    value={branchForm.name}
                    onChange={(e) =>
                      setBranchForm((current) => ({
                        ...current,
                        name: e.target.value,
                      }))
                    }
                    placeholder="e.g. Ikeja Branch"
                    style={businessInputStyle}
                  />
                </label>
                <label
                  style={{
                    display: "grid",
                    gap: 6,
                    color: "#405047",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  Branch code *
                  <input
                    required
                    maxLength={20}
                    value={branchForm.code}
                    onChange={(e) =>
                      setBranchForm((current) => ({
                        ...current,
                        code: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="e.g. IKEJA"
                    style={businessInputStyle}
                  />
                </label>
                <label
                  style={{
                    display: "grid",
                    gap: 6,
                    color: "#405047",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  Branch address
                  <input
                    value={branchForm.address}
                    onChange={(e) =>
                      setBranchForm((current) => ({
                        ...current,
                        address: e.target.value,
                      }))
                    }
                    placeholder="Street, area, city"
                    style={businessInputStyle}
                  />
                </label>
                <label
                  style={{
                    display: "grid",
                    gap: 6,
                    color: "#405047",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  Branch phone
                  <input
                    value={branchForm.phone}
                    onChange={(e) =>
                      setBranchForm((current) => ({
                        ...current,
                        phone: e.target.value,
                      }))
                    }
                    placeholder="Optional"
                    style={businessInputStyle}
                  />
                </label>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                  marginTop: 18,
                }}
              >
                <button
                  type="submit"
                  disabled={branchCreating || branchesLoading}
                  style={{
                    border: 0,
                    borderRadius: 9,
                    background: branchCreating ? "#86b99a" : "#168653",
                    color: "#fff",
                    padding: "10px 15px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: branchCreating ? "wait" : "pointer",
                  }}
                >
                  {branchCreating ? "Adding branch…" : "Add branch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showBusinessForm && (
        <div
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !businessCreating)
              setShowBusinessForm(false);
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(15, 23, 18, .48)",
            display: "grid",
            placeItems: "center",
            padding: 18,
            overflowY: "auto",
          }}
        >
          <form
            onSubmit={createBusiness}
            style={{
              width: "100%",
              maxWidth: 720,
              maxHeight: "92vh",
              overflowY: "auto",
              background: "#fff",
              borderRadius: 18,
              padding: 24,
              boxSizing: "border-box",
              boxShadow: "0 24px 80px rgba(0,0,0,.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 16,
                marginBottom: 20,
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: 21 }}>
                  Create customer business
                </h2>
                <p
                  style={{
                    margin: "7px 0 0",
                    color: "#718078",
                    fontSize: 12,
                    lineHeight: 1.5,
                  }}
                >
                  Register the business and its first branch. Owner account
                  setup comes in the next step.
                </p>
              </div>
              <button
                type="button"
                disabled={businessCreating}
                onClick={() => setShowBusinessForm(false)}
                aria-label="Close form"
                style={{
                  border: 0,
                  background: "#f1f5f2",
                  borderRadius: 8,
                  padding: 8,
                  cursor: "pointer",
                }}
              >
                <X size={17} />
              </button>
            </div>
            {businessCreateError && (
              <div
                role="alert"
                style={{
                  marginBottom: 16,
                  padding: 12,
                  borderRadius: 9,
                  background: "#fff1f0",
                  color: "#a83228",
                  fontSize: 12,
                  lineHeight: 1.5,
                }}
              >
                {businessCreateError}
              </div>
            )}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
                gap: 14,
              }}
            >
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Business name *
                <input
                  required
                  maxLength={150}
                  value={businessForm.name}
                  onChange={(e) => updateBusinessField("name", e.target.value)}
                  placeholder="e.g. Greenfield Health & Essentials"
                  style={businessInputStyle}
                />
              </label>
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Business URL slug *
                <input
                  required
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  value={businessForm.slug}
                  onChange={(e) => updateBusinessField("slug", e.target.value)}
                  placeholder="greenfield-health"
                  style={businessInputStyle}
                />
              </label>
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Business type *
                <select
                  required
                  value={businessForm.business_type}
                  onChange={(e) =>
                    updateBusinessField("business_type", e.target.value)
                  }
                  style={businessInputStyle}
                >
                  <option value="general_retail">General retail</option>
                  <option value="pharmacy">Pharmacy</option>
                  <option value="supermarket">Supermarket</option>
                  <option value="electronics">Electronics</option>
                  <option value="building_materials">Building materials</option>
                  <option value="wholesale">Wholesale</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Owner full name *
                <input
                  required
                  maxLength={150}
                  value={businessForm.owner_name}
                  onChange={(e) =>
                    updateBusinessField("owner_name", e.target.value)
                  }
                  placeholder="e.g. Rashy"
                  style={businessInputStyle}
                />
              </label>
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Owner email address *
                <input
                  required
                  type="email"
                  value={businessForm.owner_email}
                  onChange={(e) =>
                    updateBusinessField("owner_email", e.target.value)
                  }
                  placeholder="owner@example.com"
                  style={businessInputStyle}
                />
              </label>
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Business contact email
                <input
                  type="email"
                  value={businessForm.contact_email}
                  onChange={(e) =>
                    updateBusinessField("contact_email", e.target.value)
                  }
                  placeholder="contact@example.com"
                  style={businessInputStyle}
                />
              </label>
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Business phone
                <input
                  value={businessForm.contact_phone}
                  onChange={(e) =>
                    updateBusinessField("contact_phone", e.target.value)
                  }
                  placeholder="080..."
                  style={businessInputStyle}
                />
              </label>
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Business address
                <input
                  value={businessForm.address}
                  onChange={(e) =>
                    updateBusinessField("address", e.target.value)
                  }
                  placeholder="Street, area, city"
                  style={businessInputStyle}
                />
              </label>
            </div>
            <div
              style={{
                margin: "22px 0 13px",
                paddingTop: 17,
                borderTop: "1px solid #edf1ee",
              }}
            >
              <h3 style={{ margin: 0, fontSize: 15 }}>Primary branch</h3>
              <p style={{ margin: "5px 0 0", color: "#718078", fontSize: 11 }}>
                Every new business starts with one branch.
              </p>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
                gap: 14,
              }}
            >
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Branch name *
                <input
                  required
                  value={businessForm.branch_name}
                  onChange={(e) =>
                    updateBusinessField("branch_name", e.target.value)
                  }
                  style={businessInputStyle}
                />
              </label>
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Branch code *
                <input
                  required
                  maxLength={20}
                  value={businessForm.branch_code}
                  onChange={(e) =>
                    updateBusinessField(
                      "branch_code",
                      e.target.value.toUpperCase(),
                    )
                  }
                  style={businessInputStyle}
                />
              </label>
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Branch address
                <input
                  value={businessForm.branch_address}
                  onChange={(e) =>
                    updateBusinessField("branch_address", e.target.value)
                  }
                  placeholder="Optional; defaults to business address"
                  style={businessInputStyle}
                />
              </label>
              <label
                style={{
                  display: "grid",
                  gap: 6,
                  color: "#405047",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Branch phone
                <input
                  value={businessForm.branch_phone}
                  onChange={(e) =>
                    updateBusinessField("branch_phone", e.target.value)
                  }
                  placeholder="Optional"
                  style={businessInputStyle}
                />
              </label>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 24,
                paddingTop: 16,
                borderTop: "1px solid #edf1ee",
              }}
            >
              <button
                type="button"
                disabled={businessCreating}
                onClick={() => setShowBusinessForm(false)}
                style={{
                  border: "1px solid #dce7df",
                  borderRadius: 9,
                  background: "#fff",
                  color: "#315b45",
                  padding: "10px 15px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={businessCreating}
                style={{
                  border: 0,
                  borderRadius: 9,
                  background: businessCreating ? "#86b99a" : "#168653",
                  color: "#fff",
                  padding: "10px 16px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: businessCreating ? "wait" : "pointer",
                }}
              >
                {businessCreating
                  ? "Creating business…"
                  : "Create business & branch"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default PlatformAdminScreen;
