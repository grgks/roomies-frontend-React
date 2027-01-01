import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import useAuth from "@/hooks/useAuth.ts";
import LoadSpinner from "@/components/LoadSpinner.tsx";
import useScrollToTop from "@/hooks/useScrollToTop.ts";

// Eager: login is the entry point for unauthenticated users
import LoginPage from "@/pages/LoginPage.tsx";

// Lazy: everything else loads on demand
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const ExpensesPage = lazy(() => import('@/pages/ExpensesPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const CreateHousePage = lazy(() => import('@/pages/CreateHousePage'));
const HouseViewPage = lazy(() => import('@/pages/HouseViewPage'));
const SearchHousesPage = lazy(() => import('@/pages/SearchHousesPage'));
const InvitationPage = lazy(() => import('@/pages/InvitationPage'));
const SearchRoommatesPage = lazy(() => import('@/pages/SearchRoommatesPage'));
const RoommateListPage = lazy(() => import('@/pages/RoommateListPage'));
const MessageListPage = lazy(() => import('@/pages/MessageListPage'));
const MessageViewPage = lazy(() => import('@/pages/MessageViewPage'));
const InquiryChatPage = lazy(() => import('@/pages/InquiryChatPage'));
const RatingPage = lazy(() => import('@/pages/RatingPage'));
const TaskPage = lazy(() => import('@/pages/TaskPage'));
const PrivacyPage = lazy(() => import('@/pages/PrivacyPage'));
const AboutPage = lazy(() => import('@/pages/AboutPage'));
const ContactPage = lazy(() => import('@/pages/ContactPage'));
const TermsPage = lazy(() => import('@/pages/TermsPage'));
const InstructionPage = lazy(() => import('@/pages/InstructionPage'));
const AdminUsersPage = lazy(() => import('@/pages/AdminUsersPage'));
const AdminDashboardPage = lazy(() => import('@/pages/AdminDashboardPage'));
const AdminRoommatesWithoutHousePage = lazy(() => import('@/pages/AdminRoommatesWithoutHousePage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const SearchProfileSetupPage = lazy(() => import('@/pages/SearchProfileSetupPage'));
const DeactivatedAccountPage = lazy(() => import('@/pages/DeactivatedAccountPage'));
const DeleteAccountModal = lazy(() => import('@/components/DeleteAccountModal'));
const DeleteAccountPage = lazy(() => import('@/pages/DeleteAccountPage'));

/**
 * Guards pages that need a logged-in user with a roommate profile.
 * - while auth init runs: spinner (don't decide yet, the user may still turn out logged in)
 * - not logged in: /login, carrying the requested page in state.from so login can return to it
 * - logged in but no roommate profile yet: /complete-profile
 * - otherwise: render the page
 */
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
    const { isAuthenticated, isLoading, isDeactivated, hasRoommate } = useAuth();
    const location = useLocation();
    if (isLoading) return <LoadSpinner />;
    if (isDeactivated) return <DeactivatedAccountPage />; // before isAuthenticated, which is false for a closed account
    // path + query, e.g. "/inquiries/12" or "/houses/search?city=2"
    if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
    if (hasRoommate === false) return <Navigate to="/complete-profile" />;
    return <>{children}</>;
};

/**
 * Guards admin pages (SUPER_ADMIN or LIGHT_ADMIN).
 * - while auth init runs: spinner
 * - not logged in: /login, carrying the requested page like ProtectedRoute
 * - logged in without an admin role: /dashboard
 * - otherwise: render the page
 * UI guard only: the backend enforces the roles with @PreAuthorize on every admin endpoint.
 */
const AdminRoute = ({ children }: { children: React.ReactNode }) => {
    const { isAuthenticated, isLoading, isDeactivated, isAdmin } = useAuth();
    const location = useLocation();
    if (isLoading) return <LoadSpinner />;
    if (isDeactivated) return <DeactivatedAccountPage />;
    if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
    if (!isAdmin) return <Navigate to="/dashboard" />;
    return <>{children}</>;
};

/**
 * For routes that aren't protected pages but whose result depends on the login state ("/", /complete-profile).
 * Waits for auth init instead of deciding too early with isAuthenticated = false (which would bounce a
 * logged-in user to /login). Public pages (about, privacy, ...) don't use it, so they render immediately.
 */
const WaitForAuth = ({ children }: { children: React.ReactNode }) => {
    const { isLoading, isDeactivated } = useAuth();
    if (isLoading) return <LoadSpinner />;
    if (isDeactivated) return <DeactivatedAccountPage />;
    return <>{children}</>;
};

const AppRouter = () => {
    useScrollToTop();
    // No global spinner: public pages render right away (fast LCP).
    // ProtectedRoute, AdminRoute and WaitForAuth wait for auth init themselves.
    const { isAuthenticated, hasRoommate } = useAuth();
    const [searchParams] = useSearchParams();

    return (
        <>
            <Suspense fallback={<LoadSpinner />}>
        <Routes>
            {/* Public */}
            <Route path="/login" element={
                isAuthenticated ? <Navigate to="/dashboard" /> : <LoginPage />
            } />

            <Route path="/complete-profile" element={<WaitForAuth><ProfilePage /></WaitForAuth>} />

            <Route path="/setup-search-profile" element={
                <ProtectedRoute><SearchProfileSetupPage /></ProtectedRoute>
            } />

            {/* Protected */}
            <Route path="/dashboard" element={
                <ProtectedRoute><DashboardPage /></ProtectedRoute>
            } />
            <Route path="/expenses" element={
                <ProtectedRoute><ExpensesPage /></ProtectedRoute>
            } />
            <Route path="/house/create" element={
            <ProtectedRoute><CreateHousePage /></ProtectedRoute>} />

            <Route path="/house" element={
                <ProtectedRoute><HouseViewPage /></ProtectedRoute>} />

            <Route path="/houses/search" element={
                <ProtectedRoute><SearchHousesPage /></ProtectedRoute>} />

            <Route path="/invitations" element={
            <ProtectedRoute><InvitationPage /></ProtectedRoute>} />

            <Route path="/inquiries/:id" element={
                <ProtectedRoute><InquiryChatPage /></ProtectedRoute>} />

            <Route path="/roommates/search" element={
                <ProtectedRoute><SearchRoommatesPage /></ProtectedRoute>
            } />
            <Route path="/roommates" element={
                <ProtectedRoute><RoommateListPage /></ProtectedRoute>
            } />

            <Route path="/messages" element={
                <ProtectedRoute><MessageListPage /></ProtectedRoute>} />

            <Route path="/messages/house/:houseId" element={
                <ProtectedRoute><MessageViewPage /></ProtectedRoute>} />

            <Route path="/messages/private/:roommateId" element={
                <ProtectedRoute><MessageViewPage /></ProtectedRoute>} />

            <Route path="/ratings" element={
                <ProtectedRoute><RatingPage /></ProtectedRoute>} />

            <Route path="/tasks" element={
                <ProtectedRoute><TaskPage /></ProtectedRoute>} />

            <Route path="/delete-account" element={
                <DeleteAccountPage />} />

            <Route path="/privacy" element={
                <PrivacyPage />} />

            <Route path="/instructions" element={
                <InstructionPage />} />

            <Route path="/terms" element={
                <TermsPage />} />

            <Route path="/about" element={
                <AboutPage />} />

            <Route path="/contact" element={
                <ContactPage />} />

            <Route path="/admin" element={
                <AdminRoute><AdminDashboardPage /></AdminRoute>
            } />
            <Route path="/admin/users" element={
                <AdminRoute><AdminUsersPage /></AdminRoute>
            } />

            <Route path="/admin/roommates-without-house" element={
                <AdminRoute><AdminRoommatesWithoutHousePage /></AdminRoute>
            } />


            {/* Root: Keycloak register/logout return to the origin -> send to the right start page */}
            <Route path="/" element={
                <WaitForAuth>
                    {!isAuthenticated ? <Navigate to="/login" replace /> :
                        hasRoommate === false ? <Navigate to="/complete-profile" replace /> :
                            <Navigate to="/dashboard" replace />}
                </WaitForAuth>
            } />

            {/* Catch-all 404: only one "*" route, otherwise the first one always wins */}
            <Route path="*" element={<NotFoundPage />} />
        </Routes>
            </Suspense>
            {/* own Suspense: while it loads, the page behind it must stay and not turn into a spinner */}
            {searchParams.has('deleteAccount') && (
                <Suspense fallback={null}><DeleteAccountModal /></Suspense>
            )}
        </>
    );
};

export default AppRouter;