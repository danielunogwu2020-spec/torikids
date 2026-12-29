import { Redirect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { SegmentedControl } from "@/components/native";
import { Nori, PrimaryButton, Screen } from "@/components/tk";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { supabase } from "@/integrations/supabase/client";
import { signIn, signUp, useSession } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

type Mode = "signUp" | "signIn";

/** A plain sentence for what went wrong, from the sign-in service's own reason. */
function explain(error: unknown, mode: Mode): string {
  const reason = error instanceof Error ? error.message.toLowerCase() : "";
  if (reason.includes("already")) return "That email already has an account. Choose Sign in instead.";
  if (reason.includes("invalid login")) return "That email and password don't match. Check both and try again.";
  if (reason.includes("not confirmed")) return "Open the link we emailed you first, then sign in.";
  if (reason.includes("network") || reason.includes("fetch")) return "We couldn't reach ToriKids. Check your connection and try again.";
  return mode === "signUp"
    ? "We couldn't create that account. Check the email, and use a password of 6 or more characters."
    : "We couldn't sign you in. Check your email and password and try again.";
}

export default function Welcome() {
  const c = useThemeColors();
  const { session } = useSession();
  const [mode, setMode] = useState<Mode>("signUp");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (session) return <Redirect href="/" />;

  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  const passwordOk = password.length >= 6;

  const submit = async () => {
    setBusy(true);
    setProblem(null);
    setNotice(null);
    try {
      const address = email.trim().toLowerCase();
      if (mode === "signUp") {
        await signUp(address, password);
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          setNotice("Almost there. Open the link we just emailed you, then sign in here.");
          setMode("signIn");
        }
      } else {
        await signIn(address, password);
      }
    } catch (error) {
      setProblem(explain(error, mode));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen top>
      <View className="items-center">
        <Nori size={112} />
        <Text className="mt-stack font-display text-[40px] leading-[48px] text-primary">ToriKids</Text>
        <Text className="mt-inline text-center text-muted-foreground">
          African bedtime stories where your child is the hero.
        </Text>
      </View>

      <View className="mt-group gap-item">
        <SegmentedControl
          options={[
            { label: "Create account", value: "signUp" },
            { label: "Sign in", value: "signIn" },
          ]}
          value={mode}
          onChange={(next) => {
            setMode(next);
            setProblem(null);
          }}
        />

        <View className="gap-inline">
          <Text variant="caption">Parent's email</Text>
          <Input
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            accessibilityLabel="Parent's email"
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            className="min-h-[56px]"
          />
        </View>

        <View className="gap-inline">
          <Text variant="caption">Password</Text>
          <View className="flex-row items-center rounded-control bg-input">
            <Input
              value={password}
              onChangeText={setPassword}
              placeholder={mode === "signUp" ? "6 or more characters" : "Your password"}
              accessibilityLabel="Password"
              secureTextEntry={!showPassword}
              textContentType={mode === "signUp" ? "newPassword" : "password"}
              autoComplete={mode === "signUp" ? "new-password" : "current-password"}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={() => {
                if (emailOk && passwordOk && !busy) void submit();
              }}
              className="min-h-[56px] flex-1 bg-transparent"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showPassword ? "Hide password" : "Show password"}
              onPress={() => setShowPassword((shown) => !shown)}
              className="min-h-[56px] min-w-[56px] items-center justify-center active:opacity-60"
            >
              <SymbolView
                {...symbolProps(showPassword ? "eye.slash" : "eye", showPassword ? {} : { android: "visibility" })}
                size={22}
                tintColor={c.mutedForeground}
              />
            </Pressable>
          </View>
          {mode === "signUp" && password.length > 0 && !passwordOk ? (
            <Text variant="caption">Add {6 - password.length} more {6 - password.length === 1 ? "character" : "characters"}.</Text>
          ) : null}
        </View>

        {notice ? <Text className="text-primary">{notice}</Text> : null}
        {problem ? <Text className="text-destructive">{problem}</Text> : null}

        <PrimaryButton
          label={mode === "signUp" ? "Create account" : "Sign in"}
          busy={busy}
          disabled={!emailOk || !passwordOk}
          onPress={submit}
        />
        <Text variant="caption" className="text-center">
          {mode === "signUp"
            ? "One parent account. Your child's profile comes next."
            : "Use the same email and password as on the ToriKids website."}
        </Text>
      </View>
    </Screen>
  );
}
