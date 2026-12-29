import { useState } from "react";
import { View } from "react-native";

import { Stepper, Toggle } from "@/components/native";
import { Chip, PrimaryButton, SectionTitle } from "@/components/tk";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { CULTURES } from "@/lib/story-options";

export interface ChildDetails {
  name: string;
  age: number;
  culture?: string;
}

/** Child's name, age and culture, with the parent's consent to store them. */
export function ChildForm({ busy, onSubmit, onPrivacy }: { busy: boolean; onSubmit: (child: ChildDetails) => void; onPrivacy: () => void }) {
  const [name, setName] = useState("");
  const [age, setAge] = useState(5);
  const [culture, setCulture] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);

  return (
    <View>
      <SectionTitle>Child's first name</SectionTitle>
      <Input
        value={name}
        onChangeText={setName}
        placeholder="Ada"
        autoCapitalize="words"
        autoCorrect={false}
        textContentType="givenName"
        maxLength={40}
        returnKeyType="done"
        className="min-h-[56px] text-[20px]"
      />

      <View className="mt-group">
        <Stepper label="Age" value={age} min={2} max={12} onChange={setAge} format={(value) => `${value} years`} />
      </View>

      <SectionTitle>Culture (optional)</SectionTitle>
      <View className="flex-row flex-wrap gap-stack">
        {CULTURES.map((option) => (
          <Chip
            key={option}
            label={option}
            selected={culture === option}
            onPress={() => setCulture(culture === option ? null : option)}
          />
        ))}
      </View>

      <View className="mt-group">
        <Toggle
          label="I'm this child's parent or guardian"
          detail="I agree to ToriKids storing their first name, age and culture to write their stories."
          value={consent}
          onChange={setConsent}
        />
        <Text variant="caption" className="mt-stack text-primary" onPress={onPrivacy}>
          What we store, and how to delete it
        </Text>
      </View>

      <View className="mt-group">
        <PrimaryButton
          label="Continue"
          busy={busy}
          disabled={!name.trim() || !consent}
          onPress={() => onSubmit({ name: name.trim(), age, ...(culture ? { culture } : {}) })}
        />
      </View>
    </View>
  );
}
