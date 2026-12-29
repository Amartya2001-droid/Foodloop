import { HashRouter, Route, Routes } from "react-router-dom";
import Layout from "@/components/Layout";
import ScrollToTop from "@/components/ScrollToTop";
import { StoreProvider } from "@/data/store";
import FindFoodPage from "@/pages/FindFoodPage";
import HomePage from "@/pages/HomePage";
import ListingDetailPage from "@/pages/ListingDetailPage";
import NotFoundPage from "@/pages/NotFoundPage";
import PickupsPage from "@/pages/PickupsPage";
import MonitorPage from "@/pages/MonitorPage";
import ImpactPage from "@/pages/ImpactPage";
import OrganizationDetailPage from "@/pages/OrganizationDetailPage";
import OrganizationsPage from "@/pages/OrganizationsPage";
import PostFoodPage from "@/pages/PostFoodPage";

export function AppRoutes() {
  return (
    <Layout>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/food" element={<FindFoodPage />} />
        <Route path="/food/:id" element={<ListingDetailPage />} />
        <Route path="/post" element={<PostFoodPage />} />
        <Route path="/pickups" element={<PickupsPage />} />
        <Route path="/monitor" element={<MonitorPage />} />
        <Route path="/impact" element={<ImpactPage />} />
        <Route path="/organizations" element={<OrganizationsPage />} />
        <Route path="/organizations/:id" element={<OrganizationDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
}

/** Hash routing keeps deep links working on static hosts such as GitHub Pages. */
export default function App() {
  return (
    <StoreProvider>
      <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppRoutes />
      </HashRouter>
    </StoreProvider>
  );
}
