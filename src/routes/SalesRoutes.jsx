import React from 'react'
import { Route } from 'react-router-dom'
import ProtectedRoute from '../components/guards/ProtectedRoute'
import SalesPortal from '../pages/sales/SalesPortal'

export default function SalesRoutes() {
  return (
    <>
      <Route
        path="/sales/dashboard"
        element={
          <ProtectedRoute roles={['sales_leader', 'sales_agent']}>
            <SalesPortal />
          </ProtectedRoute>
        }
      />
    </>
  )
}
