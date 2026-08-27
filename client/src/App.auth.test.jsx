import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.jsx";
import { AuthProvider } from "./auth/AuthProvider.jsx";
import {
  changeAccountPassword,
  loginAccount,
  logoutAccount,
  registerAccount,
  restoreSession,
} from "./lib/authApi.js";
import { getHealth } from "./lib/healthApi.js";
import { getProfile, updateProfile } from "./lib/profileApi.js";

vi.mock("./lib/healthApi.js", () => ({
  getHealth: vi.fn(),
}));

vi.mock("./lib/authApi.js", () => ({
  changeAccountPassword: vi.fn(),
  deleteAccount: vi.fn(),
  exportAccountData: vi.fn(),
  loginAccount: vi.fn(),
  logoutAccount: vi.fn(),
  registerAccount: vi.fn(),
  restoreSession: vi.fn(),
}));

vi.mock("./lib/profileApi.js", () => ({
  getProfile: vi.fn(),
  updateProfile: vi.fn(),
}));

const student = {
  id: "student-id",
  email: "student@example.com",
  roles: ["student"],
  status: "active",
  createdAt: "2026-08-26T00:00:00.000Z",
};

const healthyResponse = {
  success: true,
  data: {
    status: "healthy",
    service: "careercompass-api",
    version: "1.0.0",
    timestamp: "2026-08-25T18:30:00.000Z",
    uptimeSeconds: 42,
    database: { status: "connected", readyState: 1 },
    queue: { status: "inline", driver: "inline", waiting: 0, active: 0, worker: "not-required" },
  },
  message: "API and database are operational.",
  error: null,
  details: null,
  requestId: "request-id",
};

const emptyProfile = {
  fullName: "",
  headline: "",
  bio: "",
  location: "",
  phone: "",
  education: [],
  links: { github: "", linkedin: "", website: "" },
  visibility: { email: false, phone: false, location: false },
  preferences: { targetRoles: [], workModes: [], weeklyLearningHours: 5 },
  completion: { percentage: 0, missingFields: ["fullName"] },
};

function renderApp(route = "/") {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("CareerCompass application", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    restoreSession.mockResolvedValue(null);
    getHealth.mockResolvedValue(healthyResponse);
    getProfile.mockResolvedValue(emptyProfile);
  });

  it("renders the live API and database health response", async () => {
    renderApp();

    expect(await screen.findByText("All systems operational")).toBeInTheDocument();
    expect(screen.getByText("API connected")).toBeInTheDocument();
    expect(screen.getByText("MongoDB connected")).toBeInTheDocument();
    expect(screen.getByText("inline queue inline")).toBeInTheDocument();
  });

  it("redirects an unauthenticated dashboard request to the session-expired state", async () => {
    renderApp("/dashboard");

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByText("Sign in to open your dashboard.")).toBeInTheDocument();
  });

  it("signs in and opens the protected dashboard", async () => {
    const user = userEvent.setup();
    loginAccount.mockResolvedValue(student);
    renderApp("/login");

    await screen.findByRole("heading", { name: "Sign in" });
    await user.type(screen.getByLabelText("Email address"), student.email);
    await user.type(screen.getByLabelText(/^Password/), "SecurePass123");
    await user.click(screen.getByRole("button", { name: "Sign in securely" }));

    expect(await screen.findByText(student.email)).toBeInTheDocument();
    expect(screen.getByText("Secure and active")).toBeInTheDocument();
    expect(loginAccount).toHaveBeenCalledWith({
      email: student.email,
      password: "SecurePass123",
    });
  });

  it("registers a new account and enters the protected workspace", async () => {
    const user = userEvent.setup();
    registerAccount.mockResolvedValue(student);
    renderApp("/register");

    await screen.findByRole("heading", { name: "Create account" });
    await user.type(screen.getByLabelText("Email address"), student.email);
    await user.type(screen.getByLabelText(/^Password/), "SecurePass123");
    await user.type(screen.getByLabelText("Confirm password"), "SecurePass123");
    await user.click(screen.getByRole("button", { name: "Create secure account" }));

    expect(await screen.findByText(student.email)).toBeInTheDocument();
    expect(registerAccount).toHaveBeenCalledWith({
      email: student.email,
      password: "SecurePass123",
    });
  });

  it("changes the password from the protected dashboard", async () => {
    const user = userEvent.setup();
    restoreSession.mockResolvedValue(student);
    changeAccountPassword.mockResolvedValue(student);
    renderApp("/dashboard");

    await screen.findByText(student.email);
    await user.type(screen.getByLabelText("Current password"), "SecurePass123");
    await user.type(screen.getByLabelText("New password"), "NewSecurePass456");
    await user.type(screen.getByLabelText("Confirm new password"), "NewSecurePass456");
    await user.click(screen.getByRole("button", { name: "Change password" }));

    expect(
      await screen.findByText("Password changed. Every older session has been revoked."),
    ).toBeInTheDocument();
    expect(changeAccountPassword).toHaveBeenCalledWith({
      currentPassword: "SecurePass123",
      newPassword: "NewSecurePass456",
    });
  });

  it("signs out and returns to the public landing page", async () => {
    const user = userEvent.setup();
    restoreSession.mockResolvedValue(student);
    logoutAccount.mockResolvedValue();
    renderApp("/dashboard");

    await screen.findByText(student.email);
    await user.click(screen.getByRole("button", { name: "Sign out" }));

    expect(
      await screen.findByRole("heading", {
        name: "One profile. Clearer proof. Better next steps.",
      }),
    ).toBeInTheDocument();
    expect(logoutAccount).toHaveBeenCalledOnce();
  });

  it("loads and saves the authenticated student's profile", async () => {
    const user = userEvent.setup();
    restoreSession.mockResolvedValue(student);
    updateProfile.mockResolvedValue({
      ...emptyProfile,
      fullName: "Nikhil Reddy",
      completion: { percentage: 13, missingFields: [] },
    });
    renderApp("/profile");

    const nameInput = await screen.findByLabelText("Full name");
    await user.type(nameInput, "Nikhil Reddy");
    await user.click(screen.getByRole("button", { name: "Save profile" }));

    expect(
      await screen.findByText("Profile saved and completion recalculated."),
    ).toBeInTheDocument();
    expect(updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({ fullName: "Nikhil Reddy" }),
    );
  });
});
