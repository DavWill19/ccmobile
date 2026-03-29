import * as React from "react";
import {
    Box,
    Text,
    Heading,
    VStack,
    FormControl,    Link,
    Button,
    HStack,
    Center,
    NativeBaseProvider,
} from "native-base";
import { useNavigation } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import { StyleSheet, Image, Alert, View, ImageBackground, Switch, TextInput } from "react-native";
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { Ionicons } from '@expo/vector-icons';
import { UserContext } from "./UserContext";
import { configureNotificationHandling, syncPushTokenWithBackend } from "../utils/notifications";
import { safeApi, getErrorMessage } from "../utils/apiClient";

export function Login() {
    const navigation = useNavigation();
    const { setValue } = React.useContext(UserContext);
    const [formData, setFormData] = React.useState({ username: "", password: "" });
    const [isLoading, setIsLoading] = React.useState(false);
    const [passwordType, setPasswordType] = React.useState(true);
    const [rememberPassword, setRememberPassword] = React.useState(false);

    React.useEffect(() => {
        configureNotificationHandling();

        async function getStoredCredentials() {
            const storedRememberPassword = await SecureStore.getItemAsync("rememberPassword");
            const storedUsername = await SecureStore.getItemAsync("username");
            const storedPassword = await SecureStore.getItemAsync("password");

            // Migration: if older builds stored credentials without a remember flag,
            // preserve existing behavior for that user.
            const shouldRemember = storedRememberPassword === "true" || (!storedRememberPassword && !!storedUsername && !!storedPassword);
            setRememberPassword(shouldRemember);

            if (shouldRemember && storedUsername && storedPassword) {
                setFormData({ username: storedUsername, password: storedPassword });
            } else if (storedUsername) {
                setFormData((prev) => ({ ...prev, username: storedUsername }));
            }
        }

        getStoredCredentials();
    }, []);

    async function handleRememberPasswordChange(value) {
        setRememberPassword(value);
        await SecureStore.setItemAsync("rememberPassword", value ? "true" : "false");

        if (!value) {
            await SecureStore.deleteItemAsync("password");
        }
    }

    async function handleSubmit() {
        setIsLoading(true);

        const username = (formData.username || "").trim().toLowerCase();
        const password = formData.password || "";
        const genericLoginMessage = "Please check your internet or email/password and try again.";

        try {
            const result = await safeApi("/crewuser/login", {
                method: "POST",
                headers: {
                    authorization: "jwt",
                    Accept: "application/json, text/html, */*",
                },
                body: {
                    username,
                    password,
                },
            });

            if (result.ok && result.data?.success) {
                const data = result.data;
                await SecureStore.setItemAsync("token", data.token);
                await SecureStore.setItemAsync("username", data.user.username);

                if (rememberPassword) {
                    await SecureStore.setItemAsync("rememberPassword", "true");
                    await SecureStore.setItemAsync("password", password);
                } else {
                    await SecureStore.setItemAsync("rememberPassword", "false");
                    await SecureStore.deleteItemAsync("password");
                }

                const loggedInUser = data.user;
                setValue(loggedInUser);

                try {
                    await syncPushTokenWithBackend(loggedInUser, setValue);
                } catch (notificationErr) {
                    console.log("Push token sync failed:", notificationErr);
                }

                setIsLoading(false);
                navigation.navigate('Root');
            } else {
                setIsLoading(false);
                Alert.alert("Could not sign in.", genericLoginMessage, [{ text: "OK" }]);
            }
        } catch (err) {
            setIsLoading(false);
            console.log("Login error:", getErrorMessage(err));
            Alert.alert("Could not sign in.", genericLoginMessage, [{ text: "OK" }]);
        }
    }

    return (
        <NativeBaseProvider>
            <Center flex={1} px="3">
                <Box mx="auto" safeArea p="2" py="4" w="100%" maxW="340">
                    <Image style={styles.title} source={require('../assets/images/crewcoinlogo.png')} />
                    <Heading
                        _dark={{ color: "warmGray.200" }}
                        color="coolGray.600"
                        fontWeight="medium"
                        size="xs"
                    >
                        Sign in to continue!
                    </Heading>

                    <VStack space={3} mt="5">
                        <FormControl>
                            <FormControl.Label>Email ID</FormControl.Label>
                            <TextInput
                                style={styles.border}
                                value={formData.username}
                                onChangeText={(username) => setFormData((prev) => ({ ...prev, username }))}
                                autoCapitalize="none"
                                autoCorrect={false}
                                keyboardType="email-address"
                                textContentType="username"
                                returnKeyType="next"
                            />
                        </FormControl>

                        <FormControl>
                            <FormControl.Label>Password</FormControl.Label>
                            <TextInput
                                style={styles.border}
                                value={formData.password}
                                secureTextEntry={passwordType}
                                onChangeText={(password) => setFormData((prev) => ({ ...prev, password }))}
                                autoCapitalize="none"
                                autoCorrect={false}
                                textContentType="password"
                                returnKeyType="done"
                            />
                            <Button
                                ml="auto"
                                onPress={() => setPasswordType((prev) => !prev)}
                                variant="link"
                                _text={{
                                    fontSize: "xs",
                                    fontWeight: "medium",
                                    color: "coolGray.600",
                                }}
                            >
                                <Ionicons name="eye" size={12} color="#BCBCBC" />
                                {passwordType ? " Show" : " Hide"}
                            </Button>

                            <HStack alignItems="center" justifyContent="space-between" mt="1">
                                <Text fontSize="sm" color="coolGray.600">Remember password</Text>
                                <Switch
                                    value={rememberPassword}
                                    onValueChange={handleRememberPasswordChange}
                                    trackColor={{ false: "#d1d5db", true: "#facc15" }}
                                    thumbColor={rememberPassword ? "#f59e0b" : "#f3f4f6"}
                                />
                            </HStack>

                            <Link
                                _text={{
                                    color: "indigo.500",
                                    fontWeight: "medium",
                                    fontSize: "sm",
                                }}
                                href="https://www.crewcoin.app/#/forgotpassword"
                            >
                                Forgot Password?
                            </Link>
                        </FormControl>

                        <Button mt="2" colorScheme="yellow" isLoading={isLoading} isDisabled={isLoading} isLoadingText="Signing you in..." onPress={handleSubmit}>
                            Sign in
                        </Button>

                        <HStack mt="6" justifyContent="center">
                            <Text fontSize="sm" color="coolGray.600">
                                I'm a new user.{" "}
                            </Text>
                            <Link
                                _text={{
                                    color: "indigo.500",
                                    fontWeight: "medium",
                                    fontSize: "sm",
                                }}
                                onPress={() => navigation.navigate("Signup")}
                            >
                                Sign Up
                            </Link>
                        </HStack>

                        <HStack mb="6" justifyContent="center">
                            <Text fontSize="sm" color="coolGray.600">
                                I'm an administrator.{" "}
                            </Text>
                            <Link
                                _text={{
                                    color: "indigo.500",
                                    fontWeight: "medium",
                                    fontSize: "sm",
                                }}
                                href="https://www.crewcoin.app/#/signup"
                            >
                                Setup New Organization
                            </Link>
                        </HStack>
                    </VStack>
                </Box>
            </Center>
        </NativeBaseProvider>
    );
}

export default function LoginScreen() {
    const [showBrandSplash, setShowBrandSplash] = React.useState(true);

    React.useEffect(() => {
        const timer = setTimeout(() => {
            setShowBrandSplash(false);
        }, 2000);

        return () => clearTimeout(timer);
    }, []);

    if (showBrandSplash) {
        return (
            <View style={styles.brandSplashContainer}>
                <ImageBackground
                    source={require('../assets/images/splash.png')}
                    resizeMode="cover"
                    style={styles.brandSplashImage}
                />
            </View>
        );
    }

    return (
        <KeyboardAwareScrollView
            style={{ flex: 1, backgroundColor: '#fff' }}
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
            resetScrollToCoords={{ x: 0, y: 0 }}
            keyboardShouldPersistTaps="handled"
            enableOnAndroid
            extraScrollHeight={40}
            extraHeight={120}
        >
            <Login />
        </KeyboardAwareScrollView>
    );
}

const styles = StyleSheet.create({
    brandSplashContainer: {
        flex: 1,
        backgroundColor: '#ffffff',
    },
    brandSplashImage: {
        flex: 1,
        width: '100%',
        height: '100%',
    },
    title: {
        width: '100%',
        height: 96,
        resizeMode: 'contain',
        alignSelf: 'center',
        marginBottom: 8,
    },
    border: {
        borderWidth: 1,
        padding: 5,
        borderRadius: 5,
        borderColor: 'lightgray',
    }
});


