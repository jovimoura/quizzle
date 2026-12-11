import { Link, createBrowserRouter } from "react-router"

import { RequireAuth } from "@/components/admin/require-auth"
import { buttonVariants } from "@/components/ui/button"
import { AdminDashboardPage } from "@/app/routes/admin/dashboard"
import { AdminLayout } from "@/app/routes/admin/layout"
import { AdminLeadsPage } from "@/app/routes/admin/leads"
import { AdminLoginPage } from "@/app/routes/admin/login"
import { HomePage } from "@/app/routes/home"
import { NotFoundPage } from "@/app/routes/not-found"
import { QuizPage } from "@/app/routes/quiz"
import { QuizContactPage } from "@/app/routes/quiz-contact"
import { ResultPage } from "@/app/routes/result"

function RouteErrorPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-semibold">Algo deu errado.</h1>
      <p className="text-muted-foreground">Tente novamente ou volte para o início.</p>
      <Link to="/" className={buttonVariants()}>
        Voltar ao início
      </Link>
    </main>
  )
}

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/quiz", element: <QuizPage /> },
      { path: "/quiz/contato", element: <QuizContactPage /> },
      { path: "/resultado", element: <ResultPage /> },
      { path: "/admin/login", element: <AdminLoginPage /> },
      {
        path: "/admin",
        element: (
          <RequireAuth>
            <AdminLayout />
          </RequireAuth>
        ),
        children: [
          { index: true, element: <AdminDashboardPage /> },
          { path: "leads", element: <AdminLeadsPage /> },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
])
