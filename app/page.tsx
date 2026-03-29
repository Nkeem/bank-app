"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CreditCard,
  DollarSign,
  Send,
  TrendingUp,
  Wallet,
  Plus,
  X,
  Repeat,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { supabase } from "@/lib/supabase";
import {
  LineChart,
  Line,
  XAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const rates = [
  { pair: "USD/EUR", value: 0.92 },
  { pair: "EUR/USD", value: 1.09 },
  { pair: "USD/RUB", value: 91.34 },
  { pair: "RUB/USD", value: 0.0109 },
  { pair: "EUR/RUB", value: 99.28 },
  { pair: "RUB/EUR", value: 0.0101 },
];

type Account = {
  id: string;
  name: string;
  balance: number;
  currency: string;
  user_id?: string;
};

type Transaction = {
  id: string;
  from_account_id: string;
  to_account_id: string;
  amount: number;
  created_at: string;
  user_id?: string;
};

type Notice = {
  id: number;
  type: "success" | "error";
  title: string;
  description: string;
};

export default function Home() {
  const router = useRouter();

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactionsData, setTransactionsData] = useState<Transaction[]>([]);

  const [name, setName] = useState("");
  const [balance, setBalance] = useState("");
  const [currency, setCurrency] = useState("");

  const [fromAccount, setFromAccount] = useState("");
  const [toAccount, setToAccount] = useState("");
  const [transferAmount, setTransferAmount] = useState("");

  const [exchangeFrom, setExchangeFrom] = useState("");
  const [exchangeToCurrency, setExchangeToCurrency] = useState("");
  const [exchangeAmount, setExchangeAmount] = useState("");

  const [isAddAccountOpen, setIsAddAccountOpen] = useState(false);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isExchangeOpen, setIsExchangeOpen] = useState(false);

  const [notices, setNotices] = useState<Notice[]>([]);

  const showNotice = (
    type: "success" | "error",
    title: string,
    description: string
  ) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);

    setNotices((prev) => [...prev, { id, type, title, description }]);

    setTimeout(() => {
      setNotices((prev) => prev.filter((notice) => notice.id !== id));
    }, 3200);
  };

  const loadDashboardData = async () => {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      router.push("/auth");
      return null;
    }

    const { data: accountsData, error: accountsError } = await supabase
      .from("accounts")
      .select("*")
      .eq("user_id", user.id);

    if (accountsError) {
      console.error("Ошибка загрузки счетов:", accountsError.message);
      showNotice("error", "Accounts loading failed", accountsError.message);
      return user;
    }

    setAccounts(accountsData || []);

    const { data: txData, error: txError } = await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (txError) {
      console.error("Ошибка загрузки транзакций:", txError.message);
      showNotice("error", "Transactions loading failed", txError.message);
      return user;
    }

    const userAccountIds = new Set((accountsData || []).map((a) => a.id));

    const filteredTransactions = (txData || []).filter(
      (tx) =>
        userAccountIds.has(tx.from_account_id) ||
        userAccountIds.has(tx.to_account_id)
    );

    setTransactionsData(filteredTransactions);

    return user;
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const logout = async () => {
    await supabase.auth.signOut();
    router.push("/auth");
  };

  const resetAccountForm = () => {
    setName("");
    setBalance("");
    setCurrency("");
  };

  const resetTransferForm = () => {
    setFromAccount("");
    setToAccount("");
    setTransferAmount("");
  };

  const resetExchangeForm = () => {
    setExchangeFrom("");
    setExchangeToCurrency("");
    setExchangeAmount("");
  };

  const createAccount = async () => {
    if (!name || !balance || !currency) {
      showNotice(
        "error",
        "Missing fields",
        "Fill in name, balance, and currency."
      );
      return;
    }

    const user = await loadDashboardData();
    if (!user) return;

    const { error } = await supabase.from("accounts").insert([
      {
        name,
        balance: Number(balance),
        currency: currency.toUpperCase(),
        user_id: user.id,
      },
    ]);

    if (error) {
      console.error("createAccount:", error.message);
      showNotice("error", "Account creation failed", error.message);
      return;
    }

    resetAccountForm();
    setIsAddAccountOpen(false);

    await loadDashboardData();
    showNotice(
      "success",
      "Account created",
      `${name} was added successfully.`
    );
  };

  const transferMoney = async () => {
    const amount = Number(transferAmount);

    if (!fromAccount || !toAccount || !amount || amount <= 0) {
      showNotice(
        "error",
        "Transfer error",
        "Fill in all transfer fields correctly."
      );
      return;
    }

    if (fromAccount === toAccount) {
      showNotice(
        "error",
        "Transfer error",
        "You cannot transfer to the same account."
      );
      return;
    }

    const user = await loadDashboardData();
    if (!user) return;

    const sender = accounts.find((acc) => acc.id === fromAccount);
    const receiver = accounts.find((acc) => acc.id === toAccount);

    if (!sender || !receiver) {
      showNotice("error", "Transfer error", "Accounts were not found.");
      return;
    }

    if (Number(sender.balance) < amount) {
      showNotice(
        "error",
        "Insufficient funds",
        "There is not enough money in the selected account."
      );
      return;
    }

    const newSenderBalance = Number(sender.balance) - amount;
    const newReceiverBalance = Number(receiver.balance) + amount;

    const { error: senderError } = await supabase
      .from("accounts")
      .update({ balance: newSenderBalance })
      .eq("id", fromAccount)
      .eq("user_id", user.id);

    if (senderError) {
      console.error("senderError:", senderError.message);
      showNotice("error", "Transfer failed", senderError.message);
      return;
    }

    const { error: receiverError } = await supabase
      .from("accounts")
      .update({ balance: newReceiverBalance })
      .eq("id", toAccount)
      .eq("user_id", user.id);

    if (receiverError) {
      console.error("receiverError:", receiverError.message);
      showNotice("error", "Transfer failed", receiverError.message);
      return;
    }

    const { error: txError } = await supabase.from("transactions").insert([
      {
        from_account_id: fromAccount,
        to_account_id: toAccount,
        amount,
        user_id: user.id,
      },
    ]);

    if (txError) {
      console.error("txError:", txError.message);
      showNotice(
        "error",
        "Transfer partially completed",
        txError.message
      );
      return;
    }

    resetTransferForm();
    setIsTransferOpen(false);

    await loadDashboardData();
    showNotice(
      "success",
      "Transfer completed",
      "Money was transferred successfully."
    );
  };

  const exchangeMoney = async () => {
    const amount = Number(exchangeAmount);

    if (!exchangeFrom || !exchangeToCurrency || !amount || amount <= 0) {
      showNotice(
        "error",
        "Exchange error",
        "Fill in all exchange fields correctly."
      );
      return;
    }

    const user = await loadDashboardData();
    if (!user) return;

    const sourceAccount = accounts.find((acc) => acc.id === exchangeFrom);

    if (!sourceAccount) {
      showNotice("error", "Exchange error", "Source account was not found.");
      return;
    }

    if (sourceAccount.currency === exchangeToCurrency) {
      showNotice(
        "error",
        "Exchange error",
        "Choose a different currency."
      );
      return;
    }

    if (Number(sourceAccount.balance) < amount) {
      showNotice(
        "error",
        "Insufficient funds",
        "There is not enough money for currency exchange."
      );
      return;
    }

    const rateKey = `${sourceAccount.currency}/${exchangeToCurrency}`;
    const rate = rates.find((r) => r.pair === rateKey);

    if (!rate) {
      showNotice("error", "Exchange error", "Exchange rate was not found.");
      return;
    }

    const convertedAmount = Number((amount * rate.value).toFixed(2));

    const targetAccount = accounts.find(
      (acc) => acc.currency === exchangeToCurrency
    );

    const { error: sourceError } = await supabase
      .from("accounts")
      .update({ balance: Number(sourceAccount.balance) - amount })
      .eq("id", sourceAccount.id)
      .eq("user_id", user.id);

    if (sourceError) {
      console.error("exchange sourceError:", sourceError.message);
      showNotice("error", "Exchange failed", sourceError.message);
      return;
    }

    if (!targetAccount) {
      const { data: newAccount, error: createError } = await supabase
        .from("accounts")
        .insert([
          {
            name: `${exchangeToCurrency} Account`,
            balance: convertedAmount,
            currency: exchangeToCurrency,
            user_id: user.id,
          },
        ])
        .select()
        .single();

      if (createError) {
        console.error("exchange createError:", createError.message);
        showNotice("error", "Exchange failed", createError.message);
        return;
      }

      const { error: txError } = await supabase.from("transactions").insert([
        {
          from_account_id: sourceAccount.id,
          to_account_id: newAccount.id,
          amount,
          user_id: user.id,
        },
      ]);

      if (txError) {
        console.error("exchange txError:", txError.message);
        showNotice(
          "error",
          "Exchange partially completed",
          txError.message
        );
        return;
      }

      resetExchangeForm();
      setIsExchangeOpen(false);

      await loadDashboardData();
      showNotice(
        "success",
        "Exchange completed",
        "Currency exchange was successful."
      );
      return;
    }

    const { error: targetError } = await supabase
      .from("accounts")
      .update({ balance: Number(targetAccount.balance) + convertedAmount })
      .eq("id", targetAccount.id)
      .eq("user_id", user.id);

    if (targetError) {
      console.error("exchange targetError:", targetError.message);
      showNotice("error", "Exchange failed", targetError.message);
      return;
    }

    const { error: txError } = await supabase.from("transactions").insert([
      {
        from_account_id: sourceAccount.id,
        to_account_id: targetAccount.id,
        amount,
        user_id: user.id,
      },
    ]);

    if (txError) {
      console.error("exchange txError:", txError.message);
      showNotice(
        "error",
        "Exchange partially completed",
        txError.message
      );
      return;
    }

    resetExchangeForm();
    setIsExchangeOpen(false);

    await loadDashboardData();
    showNotice(
      "success",
      "Exchange completed",
      "Currency exchange was successful."
    );
  };

  const balanceChartData = transactionsData
    .slice()
    .reverse()
    .map((_, index) => {
      const total = transactionsData
        .slice(0, index + 1)
        .reduce((sum, t) => {
          const isOutgoing = accounts.some((a) => a.id === t.from_account_id);
          const isIncoming = accounts.some((a) => a.id === t.to_account_id);

          if (isOutgoing && isIncoming) return sum;
          if (isIncoming) return sum + Number(t.amount);
          if (isOutgoing) return sum - Number(t.amount);

          return sum;
        }, 0);

      return {
        name: index + 1,
        balance: total,
      };
    });

  const totalBalance = accounts.reduce(
    (sum, account) => sum + Number(account.balance || 0),
    0
  );

  const getAccountName = (id: string) => {
    const account = accounts.find((acc) => acc.id === id);
    return account ? `${account.name} (${account.currency})` : "Unknown account";
  };

  const baseInputClass =
    "w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-500 transition focus:border-zinc-600 focus:ring-1 focus:ring-zinc-700";
  const baseSelectClass =
    "w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-3 text-sm text-white outline-none transition focus:border-zinc-600 focus:ring-1 focus:ring-zinc-700";
  const primaryButtonClass =
    "rounded-xl bg-white px-4 py-2 text-sm font-medium text-black transition hover:scale-[1.02] hover:opacity-90 active:scale-[0.99]";

  return (
    <>
      <main className="min-h-screen bg-zinc-950 text-white">
        <div className="mx-auto max-w-7xl p-6 md:p-10">
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-zinc-400">Welcome back</p>
              <h1 className="text-3xl font-semibold tracking-tight text-white">
                Banking Dashboard
              </h1>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setIsTransferOpen(true)}
                className="rounded-2xl bg-white px-4 py-2 text-sm font-medium text-black transition hover:scale-[1.02] hover:opacity-90 active:scale-[0.99]"
              >
                Transfer
              </button>
              <button
                onClick={logout}
                className="rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
              >
                Logout
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="col-span-2 border-zinc-800 bg-zinc-900/70 text-white backdrop-blur">
              <CardHeader>
                <CardDescription className="text-zinc-400">
                  Total balance
                </CardDescription>
                <div className="mt-6">
                  <Card className="border-zinc-800 bg-zinc-900/70 text-white">
                    <CardHeader>
                      <CardTitle>Balance Overview</CardTitle>
                      <CardDescription className="text-zinc-400">
                        Your balance growth over time
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={balanceChartData}>
                          <XAxis dataKey="name" stroke="#888888" />
                          <Tooltip />
                          <Line
                            type="monotone"
                            dataKey="balance"
                            strokeWidth={2}
                            dot={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </div>
                <CardTitle className="text-4xl font-semibold text-white">
                  ${totalBalance.toLocaleString()}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-white">
                    <div className="mb-3 flex items-center gap-2 text-zinc-400">
                      <Wallet className="h-4 w-4" />
                      <span className="text-sm">Accounts</span>
                    </div>
                    <p className="text-2xl font-semibold text-white">
                      {accounts.length}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-white">
                    <div className="mb-3 flex items-center gap-2 text-zinc-400">
                      <Send className="h-4 w-4" />
                      <span className="text-sm">Transfers</span>
                    </div>
                    <p className="text-2xl font-semibold text-white">
                      {transactionsData.length}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-white">
                    <div className="mb-3 flex items-center gap-2 text-zinc-400">
                      <TrendingUp className="h-4 w-4" />
                      <span className="text-sm">Monthly growth</span>
                    </div>
                    <p className="text-2xl font-semibold text-white">+12.8%</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-zinc-800 bg-gradient-to-br from-neutral-200 to-white text-black">
              <CardHeader>
                <CardDescription className="text-zinc-600">
                  Premium card
                </CardDescription>
                <CardTitle className="text-2xl text-black">
                  Visa Infinite
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex h-full flex-col justify-between gap-8">
                  <CreditCard className="h-10 w-10 text-black" />
                  <div>
                    <p className="text-lg tracking-[0.3em] text-black">
                      **** **** **** 1842
                    </p>
                    <p className="mt-2 text-sm text-zinc-700">DANIIL KIM</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2 border-zinc-800 bg-zinc-900/70 text-white">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-white">My Accounts</CardTitle>
                  <CardDescription className="text-zinc-400">
                    Manage balances across multiple currencies
                  </CardDescription>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setIsTransferOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
                  >
                    <Send className="h-4 w-4" />
                    Transfer
                  </button>

                  <button
                    onClick={() => setIsExchangeOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
                  >
                    <Repeat className="h-4 w-4" />
                    Exchange
                  </button>

                  <button
                    onClick={() => setIsAddAccountOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-black transition hover:scale-[1.02] hover:opacity-90 active:scale-[0.99]"
                  >
                    <Plus className="h-4 w-4" />
                    Add Account
                  </button>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {accounts.length === 0 ? (
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-400">
                    No accounts yet
                  </div>
                ) : (
                  accounts.map((account) => (
                    <div
                      key={account.id}
                      className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-white"
                    >
                      <div>
                        <p className="font-medium text-white">{account.name}</p>
                        <p className="text-sm text-zinc-400">
                          {account.currency}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-semibold text-white">
                          {Number(account.balance).toLocaleString()}{" "}
                          {account.currency}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="border-zinc-800 bg-zinc-900/70 text-white">
              <CardHeader>
                <CardTitle className="text-white">Exchange Rates</CardTitle>
                <CardDescription className="text-zinc-400">
                  Live market overview
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {rates.map((rate) => (
                  <div
                    key={rate.pair}
                    className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-white"
                  >
                    <span className="text-zinc-300">{rate.pair}</span>
                    <span className="font-semibold text-white">
                      {rate.value}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="mt-6">
            <Card className="border-zinc-800 bg-zinc-900/70 text-white">
              <CardHeader>
                <CardTitle className="text-white">Recent Transactions</CardTitle>
                <CardDescription className="text-zinc-400">
                  Latest activity across your accounts
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {transactionsData.length === 0 ? (
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-400">
                    No transactions yet
                  </div>
                ) : (
                  transactionsData.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-white"
                    >
                      <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-zinc-900 p-2">
                          <DollarSign className="h-4 w-4 text-zinc-300" />
                        </div>
                        <div>
                          <p className="font-medium text-white">
                            {getAccountName(tx.from_account_id)} →{" "}
                            {getAccountName(tx.to_account_id)}
                          </p>
                          <p className="text-sm text-zinc-400">
                            {new Date(tx.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 font-semibold text-white">
                        <span>{Number(tx.amount).toLocaleString()}</span>
                        <ArrowUpRight className="h-4 w-4 text-zinc-500" />
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <div className="fixed right-5 top-5 z-[100] flex w-[360px] max-w-[calc(100vw-2rem)] flex-col gap-3">
        {notices.map((notice) => (
          <div
            key={notice.id}
            className={`rounded-2xl border p-4 shadow-2xl backdrop-blur ${
              notice.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-100"
                : "border-red-500/30 bg-red-500/10 text-red-100"
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5">
                {notice.type === "success" ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-400" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-medium">{notice.title}</p>
                <p className="mt-1 text-sm text-zinc-300">{notice.description}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {isAddAccountOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-white">
                  Create Account
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Add a new currency account to your dashboard
                </p>
              </div>

              <button
                onClick={() => {
                  setIsAddAccountOpen(false);
                  resetAccountForm();
                }}
                className="rounded-xl p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <input
                placeholder="Account name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={baseInputClass}
              />

              <input
                type="number"
                placeholder="Initial balance"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                className={baseInputClass}
              />

              <input
                placeholder="Currency (USD, EUR, RUB)"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className={baseInputClass}
              />

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setIsAddAccountOpen(false);
                    resetAccountForm();
                  }}
                  className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
                >
                  Cancel
                </button>

                <button
                  onClick={createAccount}
                  className="flex-1 rounded-xl bg-white px-4 py-2 text-sm font-medium text-black transition hover:scale-[1.02] hover:opacity-90 active:scale-[0.99]"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isTransferOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-white">
                  Transfer Money
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Send money between your accounts
                </p>
              </div>

              <button
                onClick={() => {
                  setIsTransferOpen(false);
                  resetTransferForm();
                }}
                className="rounded-xl p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <select
                value={fromAccount}
                onChange={(e) => setFromAccount(e.target.value)}
                className={baseSelectClass}
              >
                <option value="">From account</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name} ({account.currency})
                  </option>
                ))}
              </select>

              <select
                value={toAccount}
                onChange={(e) => setToAccount(e.target.value)}
                className={baseSelectClass}
              >
                <option value="">To account</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name} ({account.currency})
                  </option>
                ))}
              </select>

              <input
                type="number"
                placeholder="Amount"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                className={baseInputClass}
              />

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setIsTransferOpen(false);
                    resetTransferForm();
                  }}
                  className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
                >
                  Cancel
                </button>

                <button
                  onClick={transferMoney}
                  className="flex-1 rounded-xl bg-white px-4 py-2 text-sm font-medium text-black transition hover:scale-[1.02] hover:opacity-90 active:scale-[0.99]"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isExchangeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-white">
                  Exchange Currency
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Convert money between your accounts
                </p>
              </div>

              <button
                onClick={() => {
                  setIsExchangeOpen(false);
                  resetExchangeForm();
                }}
                className="rounded-xl p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <select
                value={exchangeFrom}
                onChange={(e) => setExchangeFrom(e.target.value)}
                className={baseSelectClass}
              >
                <option value="">From account</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name} ({account.currency})
                  </option>
                ))}
              </select>

              <select
                value={exchangeToCurrency}
                onChange={(e) => setExchangeToCurrency(e.target.value)}
                className={baseSelectClass}
              >
                <option value="">To currency</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="RUB">RUB</option>
              </select>

              <input
                type="number"
                placeholder="Amount"
                value={exchangeAmount}
                onChange={(e) => setExchangeAmount(e.target.value)}
                className={baseInputClass}
              />

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setIsExchangeOpen(false);
                    resetExchangeForm();
                  }}
                  className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
                >
                  Cancel
                </button>

                <button
                  onClick={exchangeMoney}
                  className="flex-1 rounded-xl bg-white px-4 py-2 text-sm font-medium text-black transition hover:scale-[1.02] hover:opacity-90 active:scale-[0.99]"
                >
                  Exchange
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}