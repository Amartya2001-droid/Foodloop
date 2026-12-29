import { HashRouter, Route, Routes } from "react-router-dom";
import Layout from "@/components/Layout";
import { StoreProvider } from "@/data/store";
import FindFoodPage from "@/pages/FindFoodPage";
import HomePage from "@/pages/HomePage";
import Placeholder from "@/pages/Placeholder";
import PostFoodPage from "@/pages/PostFoodPage";

export function AppRoutes() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/food" element={<FindFoodPage />} />
        <Route path="/post" element={<PostFoodPage />} />
        <Route path="/pickups" element={<Placeholder title="Pickups" />} />
        <Route path="/monitor" element={<Placeholder title="Monitor" />} />
        <Route path="/impact" element={<Placeholder title="Impact" />} />
        <Route path="/organizations" element={<Placeholder title="Organizations" />} />
      </Routes>
    </Layout>
  );
}

/** Hash routing keeps deep links working on static hosts such as GitHub Pages. */
export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </StoreProvider>
  );
}
