import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import axios from "axios";
import { API } from "../App";
import Layout from "../components/Layout";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, ArrowUpRight, ArrowDownRight, PiggyBank } from "lucide-react";

function TransactionsPage({ user, token, onLogout }) {
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filterType, setFilterType] = useState("all");
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [newTransaction, setNewTransaction] = useState({
    amount: "",
    currency: "SEK",
    category: "",
    type: "expense",
    description: "",
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchData();
  }, [filterType]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [transactionsRes, categoriesRes] = await Promise.all([
        axios.get(`${API}/transactions${filterType !== 'all' ? `?type=${filterType}` : ''}`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API}/categories`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      setTransactions(transactionsRes.data);
      setCategories(categoriesRes.data);
    } catch (error) {
      console.error("Failed to fetch data", error);
      toast.error("Failed to load transactions");
    } finally {
      setLoading(false);
    }
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    try {
      await axios.post(
        `${API}/transactions`,
        {
          ...newTransaction,
          amount: parseFloat(newTransaction.amount),
          date: new Date(newTransaction.date).toISOString()
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Transaction added successfully!");
      setShowAddDialog(false);
      setNewTransaction({
        amount: "",
        currency: "SEK",
        category: "",
        type: "expense",
        description: "",
        date: new Date().toISOString().split('T')[0]
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to add transaction");
    }
  };

  const handleEditTransaction = async (e) => {
    e.preventDefault();
    try {
      await axios.put(
        `${API}/transactions/${editingTransaction.id}`,
        {
          amount: parseFloat(editingTransaction.amount),
          currency: editingTransaction.currency,
          category: editingTransaction.category,
          type: editingTransaction.type,
          description: editingTransaction.description,
          date: new Date(editingTransaction.date).toISOString()
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Transaction updated successfully!");
      setShowEditDialog(false);
      setEditingTransaction(null);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to update transaction");
    }
  };

  const handleDeleteTransaction = async (id) => {
    if (window.confirm("Are you sure you want to delete this transaction?")) {
      try {
        await axios.delete(`${API}/transactions/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Transaction deleted successfully!");
        fetchData();
      } catch (error) {
        toast.error("Failed to delete transaction");
      }
    }
  };

  const openEditDialog = (transaction) => {
    setEditingTransaction({
      ...transaction,
      date: new Date(transaction.date).toISOString().split('T')[0]
    });
    setShowEditDialog(true);
  };

  const getCategoriesForType = (type) => {
    return categories.filter(cat => cat.type === type);
  };

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="space-y-6" data-testid="transactions-page">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Transactions</h1>
            <p className="text-gray-600 mt-1">Manage your income, expenses, and savings</p>
          </div>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700" data-testid="add-transaction-button">
                <Plus className="w-4 h-4 mr-2" />
                Add Transaction
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="add-transaction-dialog">
              <DialogHeader>
                <DialogTitle>Add New Transaction</DialogTitle>
                <DialogDescription>Enter the details of your transaction</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAddTransaction} className="space-y-4">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select
                    value={newTransaction.type}
                    onValueChange={(value) => setNewTransaction({ ...newTransaction, type: value, category: "" })}
                  >
                    <SelectTrigger data-testid="transaction-type-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="expense" data-testid="type-expense">Expense</SelectItem>
                      <SelectItem value="income" data-testid="type-income">Income</SelectItem>
                      <SelectItem value="savings" data-testid="type-savings">Savings</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Amount</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      data-testid="transaction-amount-input"
                      value={newTransaction.amount}
                      onChange={(e) => setNewTransaction({ ...newTransaction, amount: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Currency</Label>
                    <Select
                      value={newTransaction.currency}
                      onValueChange={(value) => setNewTransaction({ ...newTransaction, currency: value })}
                    >
                      <SelectTrigger data-testid="transaction-currency-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SEK">SEK</SelectItem>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="GBP">GBP</SelectItem>
                        <SelectItem value="PLN">PLN</SelectItem>
                        <SelectItem value="CHF">CHF</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select
                    value={newTransaction.category}
                    onValueChange={(value) => setNewTransaction({ ...newTransaction, category: value })}
                  >
                    <SelectTrigger data-testid="transaction-category-select">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {getCategoriesForType(newTransaction.type).map((cat) => (
                        <SelectItem key={cat.id} value={cat.name} data-testid={`category-${cat.name}`}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    data-testid="transaction-date-input"
                    value={newTransaction.date}
                    onChange={(e) => setNewTransaction({ ...newTransaction, date: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description (Optional)</Label>
                  <Input
                    type="text"
                    placeholder="Add a note"
                    data-testid="transaction-description-input"
                    value={newTransaction.description}
                    onChange={(e) => setNewTransaction({ ...newTransaction, description: e.target.value })}
                  />
                </div>
                <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" data-testid="submit-transaction-button">
                  Add Transaction
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filter Tabs */}
        <Tabs value={filterType} onValueChange={setFilterType} className="w-full">
          <TabsList>
            <TabsTrigger value="all" data-testid="filter-all">All</TabsTrigger>
            <TabsTrigger value="expense" data-testid="filter-expense">Expenses</TabsTrigger>
            <TabsTrigger value="income" data-testid="filter-income">Income</TabsTrigger>
            <TabsTrigger value="savings" data-testid="filter-savings">Savings</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Transactions List */}
        <Card>
          <CardHeader>
            <CardTitle>Transaction History</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
              </div>
            ) : transactions.length > 0 ? (
              <div className="space-y-3">
                {transactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-4 rounded-lg bg-gray-50 hover:bg-gray-100"
                    data-testid={`transaction-item-${transaction.id}`}
                  >
                    <div className="flex items-center space-x-4 flex-1">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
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
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-gray-800">{transaction.category}</p>
                          <span className="text-xs px-2 py-1 rounded-full bg-gray-200 text-gray-600">
                            {transaction.type}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <p className="text-sm text-gray-500">
                            {new Date(transaction.date).toLocaleDateString()}
                          </p>
                          {transaction.description && (
                            <>
                              <span className="text-gray-400">•</span>
                              <p className="text-sm text-gray-500 truncate">{transaction.description}</p>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <p
                        className={`font-semibold text-lg ${
                          transaction.type === 'income' ? 'text-emerald-600' : 'text-gray-800'
                        }`}
                      >
                        {transaction.type === 'income' ? '+' : '-'}{transaction.amount} {transaction.currency}
                      </p>
                      <div className="flex space-x-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(transaction)}
                          data-testid={`edit-transaction-${transaction.id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteTransaction(transaction.id)}
                          data-testid={`delete-transaction-${transaction.id}`}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-32 text-gray-500">
                <p>No transactions found</p>
                <p className="text-sm">Click "Add Transaction" to get started</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edit Dialog */}
        {editingTransaction && (
          <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
            <DialogContent data-testid="edit-transaction-dialog">
              <DialogHeader>
                <DialogTitle>Edit Transaction</DialogTitle>
                <DialogDescription>Update the transaction details</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleEditTransaction} className="space-y-4">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select
                    value={editingTransaction.type}
                    onValueChange={(value) => setEditingTransaction({ ...editingTransaction, type: value, category: "" })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="expense">Expense</SelectItem>
                      <SelectItem value="income">Income</SelectItem>
                      <SelectItem value="savings">Savings</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Amount</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={editingTransaction.amount}
                      onChange={(e) => setEditingTransaction({ ...editingTransaction, amount: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Currency</Label>
                    <Select
                      value={editingTransaction.currency}
                      onValueChange={(value) => setEditingTransaction({ ...editingTransaction, currency: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SEK">SEK</SelectItem>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="GBP">GBP</SelectItem>
                        <SelectItem value="PLN">PLN</SelectItem>
                        <SelectItem value="CHF">CHF</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select
                    value={editingTransaction.category}
                    onValueChange={(value) => setEditingTransaction({ ...editingTransaction, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {getCategoriesForType(editingTransaction.type).map((cat) => (
                        <SelectItem key={cat.id} value={cat.name}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={editingTransaction.date}
                    onChange={(e) => setEditingTransaction({ ...editingTransaction, date: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description (Optional)</Label>
                  <Input
                    type="text"
                    value={editingTransaction.description || ""}
                    onChange={(e) => setEditingTransaction({ ...editingTransaction, description: e.target.value })}
                  />
                </div>
                <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700">
                  Update Transaction
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </Layout>
  );
}

export default TransactionsPage;
