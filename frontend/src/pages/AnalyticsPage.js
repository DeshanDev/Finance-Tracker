import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import axios from "axios";
import { API } from "../App";
import Layout from "../components/Layout";
import { PieChart, Pie, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from "recharts";
import { TrendingUp, PieChart as PieChartIcon, BarChart as BarChartIcon, Activity } from "lucide-react";

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

function AnalyticsPage({ user, token, onLogout }) {
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState(null);
  const [currency, setCurrency] = useState("SEK");
  const [chartType, setChartType] = useState("mixed");
  const [period, setPeriod] = useState("monthly");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [currency, period]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [summaryRes, trendsRes] = await Promise.all([
        axios.get(`${API}/analytics/summary?currency=${currency}`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API}/analytics/trends?period=${period}&currency=${currency}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      setSummary(summaryRes.data);
      setTrends(trendsRes.data);
    } catch (error) {
      console.error("Failed to fetch analytics", error);
    } finally {
      setLoading(false);
    }
  };

  const prepareExpenseChartData = () => {
    if (!summary?.expense_by_category) return [];
    return Object.entries(summary.expense_by_category)
      .map(([name, value]) => ({ name, value: parseFloat(value) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  };

  const prepareIncomeChartData = () => {
    if (!summary?.income_by_category) return [];
    return Object.entries(summary.income_by_category)
      .map(([name, value]) => ({ name, value: parseFloat(value) }))
      .sort((a, b) => b.value - a.value);
  };

  const prepareSavingsChartData = () => {
    if (!summary?.savings_by_category) return [];
    return Object.entries(summary.savings_by_category)
      .map(([name, value]) => ({ name, value: parseFloat(value) }))
      .sort((a, b) => b.value - a.value);
  };

  const renderChart = (data, title, dataKey = "value") => {
    if (!data || data.length === 0) {
      return (
        <div className="flex items-center justify-center h-[300px] text-gray-500">
          No data available
        </div>
      );
    }

    switch (chartType) {
      case "pie":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                outerRadius={80}
                fill="#8884d8"
                dataKey={dataKey}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `${value.toLocaleString()} ${currency}`} />
            </PieChart>
          </ResponsiveContainer>
        );
      
      case "bar":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(value) => `${value.toLocaleString()} ${currency}`} />
              <Bar dataKey={dataKey} fill="#10b981" radius={[8, 8, 0, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );
      
      case "line":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(value) => `${value.toLocaleString()} ${currency}`} />
              <Line type="monotone" dataKey={dataKey} stroke="#10b981" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        );
      
      default: // mixed
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(value) => `${value.toLocaleString()} ${currency}`} />
              <Bar dataKey={dataKey} fill="#10b981" radius={[8, 8, 0, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );
    }
  };

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="space-y-6" data-testid="analytics-page">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Analytics</h1>
            <p className="text-gray-600 mt-1">Insights into your financial health</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger className="w-[140px]" data-testid="analytics-currency-selector">
                <SelectValue placeholder="Currency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SEK">SEK (kr)</SelectItem>
                <SelectItem value="USD">USD ($)</SelectItem>
                <SelectItem value="EUR">EUR (€)</SelectItem>
                <SelectItem value="GBP">GBP (£)</SelectItem>
                <SelectItem value="PLN">PLN (zł)</SelectItem>
                <SelectItem value="CHF">CHF (Fr)</SelectItem>
              </SelectContent>
            </Select>
            <Select value={chartType} onValueChange={setChartType}>
              <SelectTrigger className="w-[140px]" data-testid="chart-type-selector">
                <SelectValue placeholder="Chart Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mixed" data-testid="chart-mixed">Mixed View</SelectItem>
                <SelectItem value="pie" data-testid="chart-pie">Pie Chart</SelectItem>
                <SelectItem value="bar" data-testid="chart-bar">Bar Chart</SelectItem>
                <SelectItem value="line" data-testid="chart-line">Line Chart</SelectItem>
              </SelectContent>
            </Select>
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-[140px]" data-testid="period-selector">
                <SelectValue placeholder="Period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily" data-testid="period-daily">Daily</SelectItem>
                <SelectItem value="weekly" data-testid="period-weekly">Weekly</SelectItem>
                <SelectItem value="monthly" data-testid="period-monthly">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
          </div>
        ) : (
          <>
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card className="card-hover" data-testid="income-metric">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Total Income</CardTitle>
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-800">
                    {summary?.total_income?.toLocaleString()} {currency}
                  </div>
                </CardContent>
              </Card>

              <Card className="card-hover" data-testid="expenses-metric">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Total Expenses</CardTitle>
                  <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                    <Activity className="w-4 h-4 text-red-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-800">
                    {summary?.total_expenses?.toLocaleString()} {currency}
                  </div>
                </CardContent>
              </Card>

              <Card className="card-hover" data-testid="savings-metric">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Total Savings</CardTitle>
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                    <PieChartIcon className="w-4 h-4 text-blue-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-800">
                    {summary?.total_savings?.toLocaleString()} {currency}
                  </div>
                </CardContent>
              </Card>

              <Card className="card-hover" data-testid="savings-rate-metric">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Savings Rate</CardTitle>
                  <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                    <BarChartIcon className="w-4 h-4 text-purple-600" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-800">
                    {summary?.savings_rate}%
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Category Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Expense Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  {renderChart(prepareExpenseChartData(), "Expenses")}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Income Sources</CardTitle>
                </CardHeader>
                <CardContent>
                  {renderChart(prepareIncomeChartData(), "Income")}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Savings Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  {renderChart(prepareSavingsChartData(), "Savings")}
                </CardContent>
              </Card>
            </div>

            {/* Trends Over Time */}
            <Card>
              <CardHeader>
                <CardTitle>Income vs Expenses Trends ({period})</CardTitle>
              </CardHeader>
              <CardContent>
                {trends?.data && trends.data.length > 0 ? (
                  <ResponsiveContainer width="100%" height={400}>
                    {chartType === "line" || chartType === "mixed" ? (
                      <LineChart data={trends.data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="period" />
                        <YAxis />
                        <Tooltip formatter={(value) => `${value.toLocaleString()} ${currency}`} />
                        <Legend />
                        <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} name="Income" />
                        <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} name="Expenses" />
                        <Line type="monotone" dataKey="savings" stroke="#3b82f6" strokeWidth={2} name="Savings" />
                      </LineChart>
                    ) : chartType === "bar" ? (
                      <BarChart data={trends.data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="period" />
                        <YAxis />
                        <Tooltip formatter={(value) => `${value.toLocaleString()} ${currency}`} />
                        <Legend />
                        <Bar dataKey="income" fill="#10b981" name="Income" radius={[8, 8, 0, 0]} />
                        <Bar dataKey="expenses" fill="#ef4444" name="Expenses" radius={[8, 8, 0, 0]} />
                        <Bar dataKey="savings" fill="#3b82f6" name="Savings" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    ) : (
                      <LineChart data={trends.data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="period" />
                        <YAxis />
                        <Tooltip formatter={(value) => `${value.toLocaleString()} ${currency}`} />
                        <Legend />
                        <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} name="Income" />
                        <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} name="Expenses" />
                        <Line type="monotone" dataKey="savings" stroke="#3b82f6" strokeWidth={2} name="Savings" />
                      </LineChart>
                    )}
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[400px] text-gray-500">
                    No trend data available. Start adding transactions to see trends.
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Detailed Category Tables */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Expense Details */}
              <Card>
                <CardHeader>
                  <CardTitle>Top Expenses</CardTitle>
                </CardHeader>
                <CardContent>
                  {prepareExpenseChartData().length > 0 ? (
                    <div className="space-y-3">
                      {prepareExpenseChartData().map((item, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: COLORS[index % COLORS.length] }}
                            />
                            <span className="text-sm text-gray-700">{item.name}</span>
                          </div>
                          <span className="text-sm font-semibold text-gray-800">
                            {item.value.toLocaleString()} {currency}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 text-center py-4">No expense data</p>
                  )}
                </CardContent>
              </Card>

              {/* Income Details */}
              <Card>
                <CardHeader>
                  <CardTitle>Income Sources</CardTitle>
                </CardHeader>
                <CardContent>
                  {prepareIncomeChartData().length > 0 ? (
                    <div className="space-y-3">
                      {prepareIncomeChartData().map((item, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: COLORS[index % COLORS.length] }}
                            />
                            <span className="text-sm text-gray-700">{item.name}</span>
                          </div>
                          <span className="text-sm font-semibold text-emerald-600">
                            {item.value.toLocaleString()} {currency}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 text-center py-4">No income data</p>
                  )}
                </CardContent>
              </Card>

              {/* Savings Details */}
              <Card>
                <CardHeader>
                  <CardTitle>Savings Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  {prepareSavingsChartData().length > 0 ? (
                    <div className="space-y-3">
                      {prepareSavingsChartData().map((item, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: COLORS[index % COLORS.length] }}
                            />
                            <span className="text-sm text-gray-700">{item.name}</span>
                          </div>
                          <span className="text-sm font-semibold text-blue-600">
                            {item.value.toLocaleString()} {currency}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 text-center py-4">No savings data</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}

export default AnalyticsPage;
