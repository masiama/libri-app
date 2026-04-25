import { useClerk, useUser } from "@clerk/expo";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Link } from "expo-router";
import { useState } from "react";
import { Button, Pressable, StyleSheet, Text, View } from "react-native";

type State =
  | { status: "idle" }
  | { status: "scanning" }
  | { status: "scanned"; isbn: string };

export default function Page() {
  const { user, isSignedIn, isLoaded } = useUser();
  const { signOut } = useClerk();

  const [permission, requestPermission] = useCameraPermissions();
  const [state, setState] = useState<State>({ status: "idle" });

  if (!permission || !isLoaded) {
    return <View />;
  }

  if (!isSignedIn || !user) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Welcome!</Text>
        <Link href="/(auth)/sign-in">
          <Text>Sign in</Text>
        </Link>
        <Link href="/(auth)/sign-up">
          <Text>Sign up</Text>
        </Link>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>
          We need your permission to show the camera
        </Text>
        <Button onPress={requestPermission} title="grant permission" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome!</Text>
      <Text>Hello {user?.id}</Text>
      <Pressable style={styles.button} onPress={() => signOut()}>
        <Text style={styles.buttonText}>Sign out</Text>
      </Pressable>
      {state.status === "idle" && (
        <Pressable
          style={styles.button}
          onPress={() => setState({ status: "scanning" })}
        >
          <Text style={styles.buttonText}>Scan a book</Text>
        </Pressable>
      )}
      {state.status === "scanned" && (
        <Text style={styles.message}>Scanned ISBN: {state.isbn}</Text>
      )}
      {state.status === "scanning" && (
        <CameraView
          style={styles.camera}
          barcodeScannerSettings={{ barcodeTypes: ["ean13"] }}
          onBarcodeScanned={({ data }) =>
            setState({ status: "scanned", isbn: data })
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 60,
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
  },
  message: {
    textAlign: "center",
    paddingBottom: 10,
  },
  button: {
    backgroundColor: "#0a7ea4",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },
  camera: {
    flex: 1,
  },
});
