import { useAuth, useClerk, useUser } from "@clerk/expo";
import {
  BarcodeScanningResult,
  CameraView,
  useCameraPermissions,
} from "expo-camera";
import { Link } from "expo-router";
import { fetch } from "expo/fetch";
import { useRef, useState } from "react";
import { Button, Pressable, StyleSheet, Text, View } from "react-native";

type State =
  | { status: "idle" }
  | { status: "scanning" }
  | { status: "fetching"; isbn: string }
  | { status: "found"; book: any }
  | { status: "error"; error: any };

export default function Page() {
  const { user, isSignedIn, isLoaded } = useUser();
  const { getToken } = useAuth();
  const fetching = useRef(false);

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

  const fetchBookDetails = async ({ data, type }: BarcodeScanningResult) => {
    if (fetching.current) return;
    fetching.current = true;
    console.log(type, data);
    setState({ status: "fetching", isbn: data });
    try {
      const token = await getToken();
      console.log(`${process.env.EXPO_PUBLIC_API_BASE}/api/v1/books/${data}`);
      const res = await fetch(
        `${process.env.EXPO_PUBLIC_API_BASE}/api/v1/books/${data}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!res.ok) {
        throw new Error("Book not found");
      }
      const book = await res.json();
      setState({ status: "found", book });
    } catch (error) {
      console.error(error);
      setState({ status: "error", error });
    } finally {
      fetching.current = false;
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome!</Text>
      <Text>Hello, {user.username}</Text>
      <Pressable style={styles.button} onPress={() => signOut()}>
        <Text style={styles.buttonText}>Sign out</Text>
      </Pressable>
      {(state.status === "idle" ||
        state.status === "error" ||
        state.status === "found") && (
        <Pressable
          style={styles.button}
          onPress={() => setState({ status: "scanning" })}
        >
          <Text style={styles.buttonText}>Scan a book</Text>
        </Pressable>
      )}
      {state.status === "fetching" && (
        <Text style={styles.message}>Fetching book details...</Text>
      )}
      {state.status === "scanning" && (
        <>
          <CameraView
            style={styles.camera}
            barcodeScannerSettings={{ barcodeTypes: ["ean13"] }}
            onBarcodeScanned={fetchBookDetails}
          />
          <Pressable
            style={styles.button}
            onPress={() => setState({ status: "idle" })}
          >
            <Text style={styles.buttonText}>Stop scanning</Text>
          </Pressable>
        </>
      )}
      {state.status === "found" && (
        <View>
          <Text style={styles.title}>{state.book.title}</Text>
          <Text>{state.book.authors.join(", ")}</Text>
        </View>
      )}
      {state.status === "error" && (
        <Text style={styles.message}>Error: {state.error.message}</Text>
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
