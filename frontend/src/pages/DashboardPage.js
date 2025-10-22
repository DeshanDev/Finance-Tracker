import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import axios from "axios";
import { API } from "../App";
import Layout from "../components/Layout";
import { TrendingUp, TrendingDown, Wallet, PiggyBank, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

function DashboardPage({ user, token, onLogout }) {
  const [summary, setSummary] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [currency, setCurrency] = useState("SEK");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [currency]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [summaryRes, transactionsRes] = await Promise.all([
        axios.get(`${API}/analytics/summary?currency=${currency}`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API}/transactions`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      setSummary(summaryRes.data);
      setRecentTransactions(transactionsRes.data.slice(0, 5));
    } catch (error) {
      console.error("Failed to fetch data", error);
    } finally {
      setLoading(false);
    }
  };

  const prepareExpenseChartData = () => {
    if (!summary?.expense_by_category) return [];
    return Object.entries(summary.expense_by_category).map(([name, value]) => ({
      name,
      value: parseFloat(value)
    }));
  };

  const prepareOverviewData = () => {
    if (!summary) return [];
    return [
      { name: 'Income', amount: summary.total_income, color: '#10b981' },
      { name: 'Expenses', amount: summary.total_expenses, color: '#ef4444' },
      { name: 'Savings', amount: summary.total_savings, color: '#3b82f6' }
    ];
  };

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="space-y-6" data-testid="dashboard-page">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Welcome back, {user?.name}!</h1>
            <p className="text-gray-600 mt-1">Here's your financial overview</p>
          </div>
          <Select value={currency} onValueChange={setCurrency}>
            <SelectTrigger className="w-[180px]" data-testid="currency-selector">
              <SelectValue placeholder="Select currency" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="SEK" data-testid="currency-SEK">SEK (kr)</SelectItem>
              <SelectItem value="USD" data-testid="currency-USD">USD ($)</SelectItem>
              <SelectItem value="EUR" data-testid="currency-EUR">EUR (€)</SelectItem>
              <SelectItem value="GBP" data-testid="currency-GBP">GBP (£)</SelectItem>
              <SelectItem value="PLN" data-testid="currency-PLN">PLN (zł)</SelectItem>
              <SelectItem value="CHF" data-testid="currency-CHF">CHF (Fr)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="card-hover" data-testid="income-card">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Total Income</CardTitle>
                  <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-emerald-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-800" data-testid="total-income">
                    {summary?.total_income?.toLocaleString()} {currency}
                  </div>
                </CardContent>
              </Card>

              <Card className="card-hover" data-testid="expenses-card">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Total Expenses</CardTitle>
                  <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                    <TrendingDown className="w-5 h-5 text-red-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-800" data-testid="total-expenses">
                    {summary?.total_expenses?.toLocaleString()} {currency}
                  </div>
                </CardContent>
              </Card>

              <Card className="card-hover" data-testid="savings-card">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Total Savings</CardTitle>
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <PiggyBank className="w-5 h-5 text-blue-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-800" data-testid="total-savings">
                    {summary?.total_savings?.toLocaleString()} {currency}
                  </div>
                </CardContent>
              </Card>

              <Card className="card-hover" data-testid="net-savings-card">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Net Balance</CardTitle>
                  <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-purple-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-800" data-testid="net-balance">
                    {summary?.net_savings?.toLocaleString()} {currency}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Savings Rate: {summary?.savings_rate}%
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Expense Breakdown Pie Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Expense Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  {prepareExpenseChartData().length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={prepareExpenseChartData()}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {prepareExpenseChartData().map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `${value.toLocaleString()} ${currency}`} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-[300px] text-gray-500">
                      No expense data available
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Overview Bar Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Financial Overview</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={prepareOverviewData()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip formatter={(value) => `${value.toLocaleString()} ${currency}`} />
                      <Bar dataKey="amount" fill="#10b981" radius={[8, 8, 0, 0]}>
                        {prepareOverviewData().map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Recent Transactions */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Transactions</CardTitle>
              </CardHeader>
              <CardContent>
                {recentTransactions.length > 0 ? (
                  <div className="space-y-4">
                    {recentTransactions.map((transaction) => (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between p-4 rounded-lg bg-gray-50 hover:bg-gray-100"
                        data-testid={`transaction-${transaction.id}`}
                      >
                        <div className="flex items-center space-x-4">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              transaction.type === 'income'
                                ? 'bg-emerald-100'
                                : transaction.type === 'expense'
                                ? 'bg-red-100'
                                : 'bg-blue-100'
                            }`}
                          >
                            {transaction.type === 'income' ? (
                              <ArrowUpRight className="w-5 h-5 text-emerald-600" />
                            ) : transaction.type === 'expense' ? (
                              <ArrowDownRight className="w-5 h-5 text-red-600" />
                            ) : (
                              <PiggyBank className="w-5 h-5 text-blue-600" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">{transaction.category}</p>
                            <p className="text-sm text-gray-500">
                              {new Date(transaction.date).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p
                            className={`font-semibold ${
                              transaction.type === 'income' ? 'text-emerald-600' : 'text-gray-800'
                            }`}
                          >
                            {transaction.type === 'income' ? '+' : '-'}{transaction.amount} {transaction.currency}
                          </p>
                          {transaction.description && (
                            <p className="text-sm text-gray-500">{transaction.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-32 text-gray-500">
                    <p>No transactions yet</p>
                    <p className="text-sm">Start adding your income, expenses, and savings</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </Layout>
  );
}

export default DashboardPage;
