import * as React from "react"
import {
    Box,
    Text,
    Heading,
    VStack,
    FormControl,
    Input,
    Link,
    Button,
    HStack,
    Center,
    NativeBaseProvider,
} from "native-base"
import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Image, Alert, ScrollView, KeyboardAvoidingView, Platform, TextInput, Keyboard } from "react-native";
import { useContext, useEffect } from "react";
import { UserContext } from "./UserContext";
// import * as Permissions from "expo-permissions"
import { Ionicons } from "@expo/vector-icons";
import * as expoImage from 'expo-image'; // Import expo-image
import { configureNotificationHandling, getExpoPushToken } from "../utils/notifications";
import { apiUrl } from "../utils/apiClient";

export const Signup = () => {
    const navigation = useNavigation();
    const { value, setValue } = useContext(UserContext);
    const [formData, setData] = React.useState({});
    const [user, setUser] = React.useState({});
    const [isLoading, setIsLoading] = React.useState(false);
    const [passwordType, setPasswordType] = React.useState("password");
    //loading spinner
    function Spinner() {
        if (isLoading) {
            return (
                <expoImage.Image source={require('../assets/images/genericspinner.gif')}
                    contentFit="contain"
                    style={{ marginTop: "-69%", width: '36%', height: '40%', zIndex: 2, justifyContent: "center", alignItems: "center", top: "57%", right: "-33%" }} 
                        
                    />
            )
        }
    }
    // register for expo push notifications
    const registerForPushNotificationsAsync = async () => {
        try {
            const token = await getExpoPushToken();
            if (token) {
                setData((prev) => ({ ...prev, pushToken: token }));
            }
        } catch (err) {
            console.log('Failed to get push token:', err);
        }
    };

    useEffect(() => {
        configureNotificationHandling();
        registerForPushNotificationsAsync();
    }, [])




    return (
        <Box backgroundColor="#fff" safeArea p="2" py="4" w="80%" maxW="100%">

            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={{ flex: 1 }}
            >

                {Spinner()}
                <Image style={styles.title} source={require('../assets/images/crewcoinlogo.png')} />
                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="on-drag"
                    contentContainerStyle={{ paddingBottom: 40 }}
                >
                    <Heading
                        color="amber.600"
                        fontWeight="medium"
                        size="lg"
                    >
                        Sign up to continue!
                    </Heading>

                    <VStack space={3} mt="5">
                        <FormControl>
                            <FormControl.Label>First Name</FormControl.Label>
                            <TextInput style={styles.border} placeholder="First Name" onChangeText={(value) => setData((prev) => ({ ...prev, firstname: value }))} />
                        </FormControl>
                        <FormControl>
                            <FormControl.Label>Last Name</FormControl.Label>
                            <TextInput style={styles.border} placeholder="Last Name" onChangeText={(value) => setData((prev) => ({ ...prev, lastname: value }))} />
                        </FormControl>
                        <FormControl>
                            <FormControl.Label>Email ID</FormControl.Label>
                            <TextInput style={styles.border} placeholder="Email" onChangeText={(value) => setData((prev) => ({ ...prev, username: value.toLowerCase() }))} />
                        </FormControl>
                        <FormControl>
                            <FormControl.Label>Password</FormControl.Label>
                            <TextInput style={styles.border} placeholder="Password" secureTextEntry={passwordType === "password"} onChangeText={(value) => setData((prev) => ({ ...prev, password: value }))} />
                        </FormControl>
                        <FormControl>
                            <FormControl.Label>Confirm Password</FormControl.Label>
                            <TextInput style={styles.border} placeholder="Confirm Password" secureTextEntry={passwordType === "password"} onChangeText={(value) => setData((prev) => ({ ...prev, confirmpassword: value }))} />
                        </FormControl>
                        <Button mt="-2" mb="-5"  mx="auto"
                            onPress={() => {
                                if (passwordType === "password") {
                                    setPasswordType("text");
                                } else {
                                    setPasswordType("password");
                                }
                            }}
                            variant="link"
                            _text={{
                                fontSize: "xs",
                                fontWeight: "medium",
                                color: "coolGray.600",
                                _dark: {
                                    color: "warmGray.200",
                                },
                            }}
                        >
                           <Ionicons name="eye" size={12} color="#BCBCBC"> {passwordType === "password" ? "Show" : "Hide"} </Ionicons>
                        </Button>
                        <FormControl>
                            <FormControl.Label>Phone</FormControl.Label>
                            <TextInput style={styles.border} placeholder="Phone" onChangeText={(value) => setData((prev) => ({ ...prev, phone: value }))} />
                        </FormControl>
                        <FormControl>
                            <FormControl.Label>Portal ID</FormControl.Label>
                            <TextInput style={styles.border} maxLength={8} placeholder="Portal ID" onChangeText={(value) => setData((prev) => ({ ...prev, portalId: value.toUpperCase() }))} />
                        </FormControl>
                        <Button mt="2" colorScheme="yellow"
                            onPress={() => {
                                Keyboard.dismiss();
                                if (formData.password === formData.confirmpassword && formData.password.length > 7 && /^(?=.*[0-9])(?=.*[!@#$%^&*])[a-zA-Z0-9!@#$%^&*]{6,16}$/.test(formData.password)) {

                                    if (/.+@.+\.[A-Za-z]+$/.test(formData.username)) {
                                        handleSubmit(formData, navigation, setUser, setValue, setIsLoading);
                                    } else {
                                        Alert.alert(
                                            "Alert Title",
                                            "Please enter valid email",
                                            [
                                                { text: "OK", onPress: () => console.log("OK Pressed") }
                                            ]
                                        );
                                    }
                                } else {
                                    Alert.alert(
                                        "Passwords do not match",
                                        "Password Must be at least 8 characters long and contain at least one number and one special character",
                                        [
                                            { text: "OK", onPress: () => console.log("OK Pressed") }
                                        ]
                                    );
                                }
                            }
                            }
                        >
                            Sign Up!
                        </Button>
                        
                        <VStack mb="2" justifyContent="center">
                        <Center mt="2">
                            <Text
                                fontSize="sm"
                                color="coolGray.600"
                                _dark={{
                                    color: "warmGray.200",
                                }}
                            >
                                I'm an administrator.{" "}
                            </Text>
                            <Link
                                _text={{
                                    color: "indigo.500",
                                    fontWeight: "medium",
                                    fontSize: "sm",
                                }}
                                href="https://www.crew-coin.com/#/signup"
                            >
                                Setup New Organization
                            </Link>
                            </Center>
                        </VStack>
                        <VStack justifyContent="center">
                        <Center>
                            <Text
                                fontSize="sm"
                                color="coolGray.600"
                                _dark={{
                                    color: "warmGray.200",
                                }}
                            >
                                I have an account. {" "}
                            </Text>
                            <Link
                                _text={{
                                    color: "indigo.500",
                                    fontWeight: "medium",
                                    fontSize: "sm",
                                }}
                                onPress={() => navigation.navigate("Login")}
                            >
                                Login.
                            </Link>
                            </Center>
                        </VStack>
                        
                    </VStack>
                </ScrollView>
            </KeyboardAvoidingView>
        </Box>
    )
}



function toTitleSafe(value) {
    if (!value || typeof value !== 'string') return '';
    const trimmed = value.trim();
    if (!trimmed) return '';
    return trimmed[0].toUpperCase() + trimmed.substring(1);
}

function handleSubmit(formData, navigation, setUser, setValue, setIsLoading) {
    const firstname = (formData?.firstname || '').trim();
    const lastname = (formData?.lastname || '').trim();
    const username = (formData?.username || '').trim();
    const password = formData?.password || '';
    const portalId = (formData?.portalId || '').trim();

    const missingFields = [];
    if (!firstname) missingFields.push('First Name');
    if (!lastname) missingFields.push('Last Name');
    if (!username) missingFields.push('Email');
    if (!password) missingFields.push('Password');
    if (!portalId) missingFields.push('Portal ID');

    if (missingFields.length > 0) {
        Alert.alert("Missing info", `Please fill out: ${missingFields.join(', ')}`);
        return;
    }

    setIsLoading(true)
    fetch(apiUrl("/crewuser/signup"), {
        method: "POST",
        headers: {
            authorization: "jwt",            Accept: "application/json, text/html, */*",
            "Content-Type": "application/json",        },
        body: JSON.stringify({
            "username": username,
            "password": password,
            "firstname": toTitleSafe(firstname),
            "lastname": toTitleSafe(lastname),
            "phone": formData.phone,
            "portalId": portalId,
            "pushToken": formData.pushToken

        }),
    })

        .then(res => res.json())
        .then(res => {
            if (res.success) {
                setValue(res.user);
                navigation.navigate("Root");
            } else {
                Alert.alert(
                    "Heads up",
                    `${res.err.message}`,
                    [
                        {
                            text: "Cancel",
                            onPress: () => console.log("Cancel Pressed"),
                            style: "cancel"
                        },
                        { text: "OK", onPress: () => console.log("OK Pressed") }
                    ]
                );
            }
        })
        .catch(err => {
            console.log(err);
            Alert.alert(
                "Heads up",
                "Hmm, that did not work",
                [

                    { text: "OK", onPress: () => console.log("OK Pressed") }
                ]
            )
        }
        );
    setIsLoading(false)
}

export default function SignupScreen() {

    function AppBar() {
        return (
          <>
            <Box safeAreaTop backgroundColor="#fff" />      
          </>
        )
      }
    return (
        <NativeBaseProvider>
        <AppBar />
            <ScrollView backgroundColor="#fff">
                <Center flex={1} px="3">
                    <Signup />
                </Center>
            </ScrollView>
        </NativeBaseProvider>
    )
}


const styles = StyleSheet.create({

    title: {
        width: 350,
        resizeMode: 'contain',
        marginLeft: "-14%",
        marginTop: -90,
        marginBottom: -90,

    },
    image: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        width: '100%',
    },
    border: {
        borderWidth: 1,
        padding: 10,
        borderRadius: 5,
        borderColor: '#e8e5e5',
        marginBottom: 2,
        marginLeft: 5,
        marginRight: 5,
      }  
});





