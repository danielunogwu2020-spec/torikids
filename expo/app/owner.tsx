import { Redirect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PrimaryButton, Problem } from "@/components/tk";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listAccessAccounts, setAccountAccess, type ListAccessAccountsOutput } from "@/lib/api.gen";
import { useAppData } from "@/lib/app-data";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/supabase-auth";
import { space, useThemeColors } from "@/lib/theme";

type AccessAccount = ListAccessAccountsOutput["accounts"][number];

export default function Owner() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const { session, loading } = useSession();
  const { account } = useAppData();
  const [search, setSearch] = useState("");
  const [accounts, setAccounts] = useState<AccessAccount[] | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const load = useCallback(async (term: string) => {
    const request = ++latest.current;
    setFailed(false);
    try {
      const result = await listAccessAccounts(term ? { search: term } : {});
      if (request === latest.current) setAccounts(result.accounts);
    } catch {
      if (request === latest.current) setFailed(true);
    }
  }, []);

  const owner = account?.owner === true;
  useEffect(() => {
    if (!owner) return;
    const timer = setTimeout(() => void load(search.trim()), search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [owner, search, load]);

  if (!loading && !session) return <Redirect href="/welcome" />;
  if (account && !owner) return <Redirect href="/" />;

  const change = async (target: AccessAccount, fullAccess: boolean) => {
    tick();
    const apply = (value: boolean) =>
      setAccounts((list) => list?.map((item) => (item.id === target.id ? { ...item, fullAccess: value } : item)) ?? null);
    apply(fullAccess);
    const who = target.name?.trim() || target.email || "This account";
    try {
      await setAccountAccess({ accountId: target.id, fullAccess });
      toast.show({ message: fullAccess ? `${who} now has full access` : `${who} is back on the free plan` });
    } catch {
      apply(!fullAccess);
      toast.show({ message: `Couldn't change access for ${who}. Try again.` });
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <FlatList
        data={accounts ?? []}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          readable,
          {
            paddingHorizontal: space.margin,
            paddingTop: insets.top + space.inset,
            paddingBottom: insets.bottom + space.group,
          },
        ]}
        ListHeaderComponent={
          <View className="pb-item">
            <Text variant="title">Full access</Text>
            <Text className="mt-stack text-muted-foreground">
              Switch on to give a parent full access. Switch off to put them back on the free plan.
            </Text>
            <Input
              className="mt-inset"
              value={search}
              onChangeText={setSearch}
              placeholder="Search by name or email"
              accessibilityLabel="Search accounts"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              returnKeyType="search"
            />
          </View>
        }
        renderItem={({ item, index }) => (
          <View
            className={
              index === (accounts?.length ?? 0) - 1
                ? "min-h-[64px] flex-row items-center gap-item py-stack"
                : "min-h-[64px] flex-row items-center gap-item border-b-hairline border-border py-stack"
            }
          >
            <View className="flex-1">
              <Text numberOfLines={1}>{item.name?.trim() || item.email || "Parent account"}</Text>
              {item.name?.trim() && item.email ? (
                <Text variant="caption" numberOfLines={1}>
                  {item.email}
                </Text>
              ) : null}
            </View>
            <Switch
              value={item.fullAccess}
              onValueChange={(value) => void change(item, value)}
              trackColor={{ false: c.muted, true: c.primary }}
              accessibilityLabel={`Full access for ${item.name?.trim() || item.email || "this account"}`}
            />
          </View>
        )}
        ListEmptyComponent={
          failed ? (
            <Problem message="The accounts couldn't be loaded." onRetry={() => void load(search.trim())} />
          ) : accounts ? (
            <Text className="py-group text-center text-muted-foreground">
              {search ? "No account matches that search." : "Parent accounts appear here once people sign up."}
            </Text>
          ) : (
            <View className="gap-item pt-stack">
              {[0, 1, 2, 3].map((row) => (
                <View key={row} className="min-h-[52px] rounded-control bg-muted" />
              ))}
            </View>
          )
        }
        ListFooterComponent={
          <View className="mt-group">
            <PrimaryButton quiet label="Back" onPress={() => router.back()} />
          </View>
        }
      />
    </KeyboardAvoidingView>
  );
}
