import React, { useContext, useEffect, useMemo, useState } from "react";
import {
  Alert,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TextInput,
  TouchableOpacity,
} from "react-native";
import { Box, Button, Center, Heading, HStack, NativeBaseProvider, ScrollView, Text, VStack } from "native-base";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import * as SecureStore from "expo-secure-store";
import { UserContext } from "./UserContext";
import { getErrorMessage, safeApi } from "../utils/apiClient";

const PROP_REASONS = [
  "🙌 Big help",
  "🔥 Great hustle",
  "💪 Strong work",
  "✨ Awesome attitude",
  "🤝 Great teammate",
  "🚀 Crushed it",
  "👏 Great effort",
  "🧠 Smart thinking",
  "🎯 Came through",
  "🌟 Made a difference",
  "⚡ Brought the energy",
  "😊 Positive vibes",
];

const MAX_MESSAGE_LENGTH = 120;

export default function PropsScreen() {
  const navigation = useNavigation();
  const { value } = useContext(UserContext);

  const [token, setToken] = useState("");
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedReason, setSelectedReason] = useState(PROP_REASONS[0]);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showUserSelect, setShowUserSelect] = useState(false);
  const [showReasonSelect, setShowReasonSelect] = useState(false);
  const [userSearch, setUserSearch] = useState("");

  useEffect(() => {
    let mounted = true;

    (async () => {
      const stored = await SecureStore.getItemAsync("token");
      if (!stored || !mounted) return;
      setToken(stored);

      const response = await safeApi(`/crewuser/${value.portalId}`, {
        method: "GET",
        token: stored,
        authScheme: "bearer",
      });

      if (!mounted) return;
      if (!response.ok) {
        Alert.alert("Heads up", getErrorMessage(response.error, "Could not load crew list right now."));
        return;
      }

      const roster = Array.isArray(response.data) ? response.data : [];
      const filtered = roster.filter((u) => u?._id && u.username !== value?.username && !u.disabled);
      setUsers(filtered);
      if (filtered.length) setSelectedUserId(filtered[0]._id);
    })();

    return () => {
      mounted = false;
    };
  }, [value?.portalId, value?.username]);

  const recipient = useMemo(() => users.find((u) => u._id === selectedUserId), [users, selectedUserId]);

  const filteredUsers = useMemo(() => {
    const needle = userSearch.trim().toLowerCase();
    if (!needle) return users;

    return users.filter((u) => {
      const first = (u.firstname || "").toLowerCase();
      const last = (u.lastname || "").toLowerCase();
      const full = `${first} ${last}`.trim();
      return first.includes(needle) || last.includes(needle) || full.includes(needle);
    });
  }, [users, userSearch]);

  const remaining = MAX_MESSAGE_LENGTH - message.length;

  const sendPush = async (pushToken, title, body) => {
    if (!pushToken) return;
    try {
      await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Accept-Encoding": "gzip,deflate",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ to: pushToken, title, body }),
      });
    } catch (err) {
      console.log("push failed", err);
    }
  };

  const onSubmit = async () => {
    if (!selectedUserId || !recipient) {
      Alert.alert("Pick a teammate", "Choose who you want to send Props to.");
      return;
    }

    if (!selectedReason) {
      Alert.alert("Pick a reason", "Choose one reason for Props.");
      return;
    }

    if (!token) {
      Alert.alert("Session needed", "Please log in again before sending Props.");
      navigation.navigate("Login");
      return;
    }

    setIsSubmitting(true);

    const senderName = `${value.firstname || ""} ${value.lastname || ""}`.trim();
    const recipientName = `${recipient.firstname || ""} ${recipient.lastname || ""}`.trim();
    const detail = message.trim();

    const propsResult = await safeApi(`/props`, {
      method: "POST",
      token,
      authScheme: "bearer",
      body: {
        portalId: value.portalId,
        fromUserId: value._id,
        toUserId: recipient._id,
        reason: selectedReason,
        message: detail,
      },
    });

    let result = propsResult;

    if (!propsResult.ok) {
      const title = `Props for ${recipientName}`;
      const description = detail
        ? `${senderName} sent Props to ${recipientName}\n\n${selectedReason}\n\n"${detail}"`
        : `${senderName} sent Props to ${recipientName}\n\n${selectedReason}`;

      result = await safeApi(`/announcements`, {
        method: "POST",
        token,
        authScheme: "bearer",
        body: {
          title,
          description,
          portalId: value.portalId,
        },
      });

      if (result.ok) {
        sendPush(
          recipient.pushToken,
          "You got Props!",
          detail ? `${senderName} • ${selectedReason} • "${detail}"` : `${senderName} • ${selectedReason}`
        );
      }
    }

    setIsSubmitting(false);

    if (!result.ok) {
      Alert.alert("Could not send Props", getErrorMessage(result.error, "Please try again."));
      return;
    }

    setMessage("");
    Alert.alert("Props sent 🎉", `Nice — ${recipientName} got your Props.`);
    navigation.navigate("Root");
  };

  return (
    <NativeBaseProvider>
      <Box safeAreaTop backgroundColor="#f2f2f2" />
      <HStack borderColor="gray.300" borderWidth="1" bg="amber.300" py="2" px="1" alignItems="center">
        <Ionicons name="chevron-back-sharp" size={24} color="black" onPress={() => navigation.goBack()} />
        <Heading size="lg" color="black" ml={3}>Send Props</Heading>
      </HStack>

      <ImageBackground imageStyle={{ opacity: 0.15 }} style={styles.image} source={require("../assets/images/splashbg2.png")} resizeMode="cover">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Box style={styles.heroCard}>
              <Heading size="md" color="coolGray.800">Recognize great work</Heading>
              <Text mt="1" color="coolGray.600" fontSize="sm">
                Send Props to teammates who stepped up. Pick a reason, add a short note, and celebrate wins.
              </Text>
            </Box>

            <Box style={styles.card}>
              <VStack space={4}>
                <Text bold color="coolGray.700">To</Text>
                <TouchableOpacity onPress={() => setShowUserSelect((v) => !v)}>
                  <Box style={styles.selector}>
                    <Text color={recipient ? "coolGray.800" : "coolGray.400"}>
                      {recipient ? `${recipient.firstname || ""} ${recipient.lastname || ""}`.trim() : "Select teammate"}
                    </Text>
                    <Ionicons name={showUserSelect ? "chevron-up" : "chevron-down"} size={18} color="#4b5563" />
                  </Box>
                </TouchableOpacity>

                {showUserSelect && (
                  <Box style={styles.dropdown}>
                    <Box style={styles.searchWrap}>
                      <Ionicons name="search" size={16} color="#6b7280" />
                      <TextInput
                        style={styles.searchInput}
                        value={userSearch}
                        onChangeText={setUserSearch}
                        placeholder="Search teammate..."
                        placeholderTextColor="#9ca3af"
                      />
                    </Box>

                    <ScrollView style={styles.optionsList} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
                      <VStack space={2} mt={2}>
                        {filteredUsers.map((u) => {
                          const fullName = `${u.firstname || ""} ${u.lastname || ""}`.trim();
                          const isActive = u._id === selectedUserId;
                          return (
                            <TouchableOpacity
                              key={u._id}
                              onPress={() => {
                                setSelectedUserId(u._id);
                                setShowUserSelect(false);
                              }}
                            >
                              <Box borderWidth={1} borderColor={isActive ? "cyan.500" : "coolGray.200"} bg={isActive ? "cyan.50" : "white"} borderRadius={8} p={3}>
                                <Text color="coolGray.800">{fullName || u.username}</Text>
                              </Box>
                            </TouchableOpacity>
                          );
                        })}
                        {filteredUsers.length === 0 && (
                          <Center py={4}>
                            <Text color="coolGray.500">No teammate matches that search.</Text>
                          </Center>
                        )}
                      </VStack>
                    </ScrollView>
                  </Box>
                )}

                <Text bold color="coolGray.700">Reason</Text>
                <TouchableOpacity onPress={() => setShowReasonSelect((v) => !v)}>
                  <Box style={styles.selector}>
                    <Text color="coolGray.800">{selectedReason || "Select reason"}</Text>
                    <Ionicons name={showReasonSelect ? "chevron-up" : "chevron-down"} size={18} color="#4b5563" />
                  </Box>
                </TouchableOpacity>

                {showReasonSelect && (
                  <Box style={styles.dropdown}>
                    <ScrollView style={styles.reasonList} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
                      <VStack space={2}>
                        {PROP_REASONS.map((reason) => {
                          const isActive = reason === selectedReason;
                          return (
                            <TouchableOpacity
                              key={reason}
                              onPress={() => {
                                setSelectedReason(reason);
                                setShowReasonSelect(false);
                              }}
                            >
                              <Box borderWidth={1} borderColor={isActive ? "cyan.500" : "coolGray.200"} bg={isActive ? "cyan.50" : "white"} borderRadius={8} p={3}>
                                <Text color="coolGray.800">{reason}</Text>
                              </Box>
                            </TouchableOpacity>
                          );
                        })}
                      </VStack>
                    </ScrollView>
                  </Box>
                )}

                <HStack justifyContent="space-between" alignItems="center">
                  <Text bold color="coolGray.700">Message (optional)</Text>
                  <Text fontSize="xs" color={remaining < 0 ? "red.500" : "coolGray.500"}>{remaining}</Text>
                </HStack>
                <TextInput
                  value={message}
                  onFocus={() => {
                    setShowUserSelect(false);
                    setShowReasonSelect(false);
                  }}
                  onChangeText={(t) => setMessage((t || "").slice(0, MAX_MESSAGE_LENGTH))}
                  style={styles.messageInput}
                  multiline
                  textAlignVertical="top"
                  placeholder="Say something nice..."
                  placeholderTextColor="#9ca3af"
                />

                <Button isLoading={isSubmitting} isDisabled={isSubmitting || users.length === 0} onPress={onSubmit} bg="cyan.500">
                  Send Props
                </Button>

                {!users.length && (
                  <Center>
                    <Text color="coolGray.500">No teammates available to receive Props yet.</Text>
                  </Center>
                )}
              </VStack>
            </Box>
          </ScrollView>
        </KeyboardAvoidingView>
      </ImageBackground>
    </NativeBaseProvider>
  );
}

const styles = StyleSheet.create({
  image: {
    flex: 1,
    width: "100%",
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  heroCard: {
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#d1d5db",
    padding: 14,
    marginBottom: 10,
  },
  card: {
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#d1d5db",
    padding: 14,
  },
  selector: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: "#fff",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dropdown: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    backgroundColor: "#fff",
    padding: 10,
    marginTop: -4,
  },
  optionsList: {
    maxHeight: 220,
  },
  reasonList: {
    maxHeight: 180,
  },
  searchWrap: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    color: "#111827",
  },
  messageInput: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 96,
    color: "#111827",
    backgroundColor: "#fff",
  },
});
