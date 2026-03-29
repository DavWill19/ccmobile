import "react-native-gesture-handler";

import React, { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BackHandler, useColorScheme } from "react-native";

import { useLoadedAssets } from "./hooks/useLoadedAssets";
import Navigation from "./navigation";

SplashScreen.preventAutoHideAsync().catch(() => {
  // ignore if already prevented
});

// RN 0.77+ removed BackHandler.removeEventListener.
// Some older libs still call it, so provide a compatibility shim.
if (typeof BackHandler.removeEventListener !== "function") {
  const subscriptionsByHandler = new Map();
  const originalAddEventListener = BackHandler.addEventListener?.bind(BackHandler);

  if (originalAddEventListener) {
    BackHandler.addEventListener = (eventName, handler) => {
      const subscription = originalAddEventListener(eventName, handler);
      if (eventName === "hardwareBackPress" && handler && subscription?.remove) {
        subscriptionsByHandler.set(handler, subscription);
      }
      return subscription;
    };

    BackHandler.removeEventListener = (eventName, handler) => {
      if (eventName !== "hardwareBackPress") return;
      const subscription = subscriptionsByHandler.get(handler);
      if (subscription?.remove) {
        subscription.remove();
        subscriptionsByHandler.delete(handler);
      }
    };
  }
}

export default function App() {
  const isLoadingComplete = useLoadedAssets();
  const colorScheme = useColorScheme();

  useEffect(() => {
    if (!isLoadingComplete) return;

    const timer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {
        // ignore hide failures
      });
    }, 900);

    return () => clearTimeout(timer);
  }, [isLoadingComplete]);

  if (!isLoadingComplete) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <Navigation colorScheme={colorScheme} />
      <StatusBar style="dark" backgroundColor="#f2f2f2" />
    </SafeAreaProvider>
  );
}
