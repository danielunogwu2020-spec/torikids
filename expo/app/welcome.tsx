import { Redirect } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Nori, PrimaryButton, Screen } from "@/components/tk";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { signIn, signInReady, signUp, useSession } from "@/lib/session";

export default function Welcome() {
  const { session } = useSession();
  const [mode, setMode] = useState<"signUp" | "signIn">("signUp");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (session) return <Redirect href="/" />;

  const submit = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await (mode === "signUp" ? signUp : signIn)(email.trim().toLowerCase(), password);
    } catch {
      setProblem(
        !signInReady
          ? "Sign-in for the phone app is still being connected."
          : mode === "signUp"
            ? "We couldn't create that account. Check the email, and use a password of 6 or more characters."
            : "That email and password don't match.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen top>
      <View className="items-center">
        <Nori size={132} />
        <Text className="mt-stack font-display text-[40px] leading-[48px] text-primary">ToriKids</Text>
        <Text className="mt-inline text-center text-muted-foreground">
          African bedtime stories where your child is the hero.
        </Text>
      </View>

      <View className="mt-group gap-item">
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="Parent's email"
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect={false}
          className="min-h-[56px]"
        />
        <Input
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          secureTextEntry
          textContentType={mode === "signUp" ? "newPassword" : "password"}
          autoComplete={mode === "signUp" ? "new-password" : "current-password"}
          className="min-h-[56px]"
        />
        {problem ? <Text className="text-destructive">{problem}</Text> : null}
        <PrimaryButton
          label={mode === "signUp" ? "Create account" : "Sign in"}
          busy={busy}
          disabled={!email.includes("@") || password.length < 6}
          onPress={submit}
        />
        <PrimaryButton
          quiet
          label={mode === "signUp" ? "I already have an account" : "I'm new here"}
          onPress={() => {
            setMode(mode === "signUp" ? "signIn" : "signUp");
            setProblem(null);
          }}
        />
      </View>
    </Screen>
  );
}
