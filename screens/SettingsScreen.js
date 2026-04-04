import { StyleSheet, ScrollView, ImageBackground, Image, Alert, Form, TouchableOpacity, Linking, TextInput, Switch, KeyboardAvoidingView, Platform } from "react-native";
import { NativeBaseProvider, View, Center, Text, Box, Heading, Header, Divider, Stack, HStack, VStack, AspectRatio, Button, Modal, Badge } from 'native-base';
import { Ionicons } from '@expo/vector-icons';
import posts from './sample2';
import { useNavigation } from '@react-navigation/native';
import { Component, useContext, useEffect, useMemo, useRef } from "react";
import { useState } from "react";
import { UserContext } from "./UserContext";
import moment from "moment";
import { toggleClass } from "dom-helpers";
import * as SecureStore from 'expo-secure-store';
import { FontDisplay } from "expo-font";
import Constants from 'expo-constants';
import { apiUrl } from "../utils/apiClient";

export default function SettingsScreen() {
    const { value, setValue } = useContext(UserContext);
    const { navigation } = useNavigation();


    return (
        <NativeBaseProvider>
            <AppBar />
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
            >
                <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
                    <ImageBackground imageStyle=
                        {{ opacity: 0.7 }} style={styles.image2} source={require('../assets/images/splashbg2.png')} resizeMode="cover" >
                        <Center>
                            {Example(value, setValue)}
                        </Center>
                    </ImageBackground>
                </ScrollView>
            </KeyboardAvoidingView>
        </NativeBaseProvider>
    );
}

function AppBar() {
    const navigation = useNavigation();
    return (
        <>
            <Box safeAreaTop backgroundColor="gray.100" />
            <HStack bg='amber.300' px="1" alignItems='center' borderColor="gray.300"
                borderWidth="1">
                <HStack space="4" alignItems='center'>
                    <Ionicons name="chevron-back-sharp" size={24} color="black" onPress={() => { navigation.navigate('Wallet'); }} />
                </HStack>


                <HStack bg='amber.300' py="2" px="1">
                    <Center><Heading size="lg" color="black">Account Settings</Heading></Center>
                </HStack>
            </HStack>
        </>
    )
}

function Example(value, setValue) {
    const navigation = useNavigation();
    const [formData, setData] = useState({});
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [passwordType, setPasswordType] = useState(true);
    const [token, setToken] = useState('');
    const [email, setEmail] = useState("");
    const [adminUsers, setAdminUsers] = useState([]);
    const [adminLoading, setAdminLoading] = useState(false);
    const [adminSearch, setAdminSearch] = useState("");
    const [selectedUserId, setSelectedUserId] = useState("");
    const [selfCoinAmount, setSelfCoinAmount] = useState("");
    const [selfBudgetAmount, setSelfBudgetAmount] = useState("");
    const [showSelfCoinModal, setShowSelfCoinModal] = useState(false);
    const [showSelfBudgetModal, setShowSelfBudgetModal] = useState(false);
    const [isSavingAccountTool, setIsSavingAccountTool] = useState(false);
    const accountToolLockRef = useRef(false);
    const [propsStats, setPropsStats] = useState({ lifetime: 0, month: 0 });
    const [showPropsModal, setShowPropsModal] = useState(false);

    // async function getValueFor(key) {
    //     let result = await SecureStore.getItemAsync(key);
    //     if (result !== null) {
    //         setEmail(result);
    //     }

    // }
    // getValueFor("username");

    async function getValueFor(key, key2) {
        let result = await SecureStore.getItemAsync(key);
        let result2 = await SecureStore.getItemAsync(key2);
        if (result) {
            setToken(result);
        } if (result2) {
            setEmail(result2);
        }
    }
    useEffect(() => {
        getValueFor("token", "adminEmail");
    }, []);

    async function showGettingStartedAgain() {
        try {
            const identity = value?._id || value?.username;
            if (!identity) return;

            const role = value?.admin ? 'admin' : 'user';
            const welcomeKey = `onboarding_seen_${identity}_${role}`;
            await SecureStore.deleteItemAsync(welcomeKey);

            Alert.alert('Success', 'Getting Started will show next time you open Wallet.');
            navigation.navigate('Wallet');
        } catch (err) {
            Alert.alert('Heads up', 'Could not reset Getting Started right now � please try again.');
        }
    }

    function askDeleteUser(user) {
        if (user.admin) {
            Alert.alert(
                'Delete User',
                `Are you sure you want to delete your account? This action cannot be undone and may suspend all user accounts!`,
                [
                    {
                        text: 'Cancel',
                        onPress: () => console.log('Cancel Pressed'),
                        style: 'cancel',
                    },
                    {
                        text: 'OK', onPress: () => {
                            deleteUser(user._id);
                        }
                    },
                ],
                { cancelable: false },
            );

        } else {
            Alert.alert(
                'Delete User',
                `Are you sure you want to delete your account? This action cannot be undone! You will lose any crew coin balance you may have.`,

                [
                    {
                        text: 'Cancel',
                        onPress: () => console.log('Cancel Pressed'),
                        style: 'cancel',
                    },
                    {
                        text: 'OK', onPress: () => {
                            deleteUser(user._id);
                        }
                    },
                ],
                { cancelable: false },
            );
        }
    }
    function deleteUser(id) {
        fetch(apiUrl(`/crewuser/${id}`), {
            method: "DELETE",
            headers: {
                authorization: `bearer ${token}`,                Accept: "application/json",
                "Content-Type": "application/json",            }
        })
            .then(res => res.json())
            .then(res => {
                if (res.success) {
                    navigation.navigate('Login');
                }
            })
            .catch(err => {
                Alert.alert(
                    'Heads up',
                    'Hmm, that did not work!',
                    [
                        {
                            text: 'OK',
                            onPress: () => console.log('OK Pressed'),
                            style: 'cancel',
                        },
                    ],
                    { cancelable: false },
                );
            }
            );
    }

    function passwordForm() {
        return (
            <Center>
                <Text mt="1" style={{ fontSize: 16, fontWeight: 'bold', color: "gray.800", textAlign: 'center' }} >New Password</Text>
                <TextInput
                    style={[styles.border, { width: 240, textAlign: 'center' }]}
                    secureTextEntry={passwordType}
                    onChangeText={(value) => setData({ ...formData, newPassword: value })}
                />
                <Text style={{ fontSize: 16, fontWeight: 'bold', color: "darkGray", textAlign: 'center' }}>Confirm Password</Text>
                <TextInput
                    style={[styles.border, { width: 240, textAlign: 'center' }]}
                    secureTextEntry={passwordType}
                    onChangeText={(value) => setData({ ...formData, confirmPassword: value })}
                />
                <Button
                    alignSelf="center"
                    onPress={() => setPasswordType(!passwordType)}
                    variant="link"
                    _text={{ fontSize: "xs", fontWeight: "medium", color: "coolGray.600" }}
                >
                    <Ionicons name="eye" size={13} color="#9ca3af" /> {passwordType ? " Show" : " Hide"}
                </Button>
                <Button m="1" backgroundColor="cyan.600" borderRadius="10" onPress={() => {
                    if (formData.newPassword && formData.confirmPassword) {
                        if (formData.newPassword === formData.confirmPassword && formData.newPassword.length > 7 && /^(?=.*[0-9])(?=.*[!@#$%^&*])[a-zA-Z0-9!@#$%^&*]{6,16}$/.test(formData.newPassword)) {
                            passwordChange(formData.newPassword);
                            setShowPasswordModal(false);
                            setData({ ...formData, newPassword: "", confirmPassword: "" });
                        } else {
                            Alert.alert(
                                "Passwords must match",
                                "Password must be at least 8 characters and include one number + one special character.",
                                [{ text: "OK", onPress: () => console.log("OK Pressed") }]
                            );
                        }
                    }
                }}>Save Password</Button>
                <Center mt="2" mb="1">
                    <Text style={{ fontSize: 11, color: "gray", textAlign: 'center' }} >*8+ chars, number, and special character</Text>
                </Center>
            </Center>
        )
    }

    function passwordChange(password) {
        fetch(apiUrl(`/crewuser/passchange/${value.username}`), {
            method: "PUT",
            headers: {
                authorization: `Bearer ${token}`,                Accept: "application/json",
                "Content-Type": "application/json",            },
            body: JSON.stringify({
                "password": password,
                "user": value.firstname,
            }),
        })

            .then(res => res.json())
            .then(res => {
                if (res.success) {
                    console.log("success");
                    Alert.alert(
                        "Password Changed",
                        "Your password has been changed",
                        [
                            { text: "OK", onPress: () => console.log("OK Pressed") }
                        ]
                    );
                } else {
                    console.log("fail");
                    Alert.alert(
                        "Password Change Failed",
                        "Your password could not be changed",
                        [
                            { text: "OK", onPress: () => console.log("OK Pressed") }
                        ]
                    );
                }
            })
            .catch(err => {
                Alert.alert(
                    "Heads up",
                    "Please log in again so we can keep going.",
                    [
                        { text: "OK", onPress: () => console.log("OK Pressed") }
                    ]
                )
                navigation.navigate("Login");
            }
            );
    }

    // password modal is controlled by showPasswordModal

    function superUser(user, balance) {
        if (user.superUser) {
            return (

                <Ionicons name="infinite" color="#ffcc00" mt={3} size={22} />


            )
        } else {
            return balance
        }
    }

    function coinLabel(cost) {
        return `${cost} Crew Coin${Number(cost) === 1 ? '' : 's'}`;
    }

    function getPropsTier(total) {
        const n = Number(total || 0);
        if (n >= 100) return { label: 'Hall of Fame', emoji: '👑', colorScheme: 'purple', nextAt: null };
        if (n >= 50) return { label: 'Crew Legend', emoji: '🏆', colorScheme: 'warning', nextAt: 100 };
        if (n >= 25) return { label: 'Team Favorite', emoji: '🌟', colorScheme: 'info', nextAt: 50 };
        if (n >= 10) return { label: 'Rising Star', emoji: '⭐', colorScheme: 'emerald', nextAt: 25 };
        return { label: 'Newcomer', emoji: '🌱', colorScheme: 'coolGray', nextAt: 10 };
    }

    async function loadAdminUsers() {
        if (!value?.portalId) return;
        setAdminLoading(true);
        try {
            const res = await fetch(apiUrl(`/crewuser/${value.portalId}`), {
                method: "GET",
                headers: {
                    authorization: token ? `bearer ${token}` : 'jwt',
                    Accept: "application/json",
                    "Content-Type": "application/json",
                }
            });
            const data = await res.json();
            if (Array.isArray(data)) {
                setAdminUsers(data);
            }
        } catch (err) {
            Alert.alert('Heads up', 'Could not load crew users right now.');
        } finally {
            setAdminLoading(false);
        }
    }

    useEffect(() => {
        if (value?.admin && token) {
            loadAdminUsers();
        }
    }, [value?.admin, value?.portalId, token]);

    useEffect(() => {
        async function loadPropsTotals() {
            if (!value?.portalId || !value?._id) return;
            try {
                const res = await fetch(apiUrl(`/props/totals/${value.portalId}`), {
                    method: 'GET',
                    headers: {
                        authorization: token ? `bearer ${token}` : 'jwt',
                        Accept: 'application/json',
                        'Content-Type': 'application/json',
                    },
                });
                const data = await res.json();
                if (!res.ok || !data?.success) return;
                const row = (data.leaderboard || []).find((r) => String(r.userId) === String(value._id));
                setPropsStats({
                    lifetime: Number(row?.lifetime || 0),
                    month: Number(row?.month || 0),
                });
            } catch (err) {
                // Silent fallback when props API is unavailable.
            }
        }

        loadPropsTotals();
    }, [value?._id, value?.portalId, token]);

    const filteredAdminUsers = useMemo(() => {
        const q = adminSearch.trim().toLowerCase();
        if (!q) return [];
        return adminUsers.filter((u) => {
            const name = `${u?.firstname || ''} ${u?.lastname || ''}`.toLowerCase();
            return name.includes(q);
        });
    }, [adminUsers, adminSearch]);

    const selectedUser = useMemo(() => {
        return adminUsers.find((u) => u?._id === selectedUserId) || null;
    }, [adminUsers, selectedUserId]);

    const circulationTotal = useMemo(() => {
        const users = Array.isArray(adminUsers) ? adminUsers : [];
        if (!users.length) return 0;
        const adminBalance = users
            .filter((u) => u?.admin)
            .reduce((sum, u) => sum + (Number(u?.balance) || 0), 0);
        const userTotal = users.reduce((sum, u) => sum + (Number(u?.balance) || 0), 0);
        return Math.max(0, userTotal - adminBalance);
    }, [adminUsers]);

    const propsTier = useMemo(() => getPropsTier(propsStats.lifetime), [propsStats.lifetime]);

    function syncSelectedUserDefaults(nextUserId) {
        setSelectedUserId(nextUserId);
    }

    async function quickAddToMyAccount() {
        if (isSavingAccountTool || accountToolLockRef.current) return;
        if (!value?._id) {
            Alert.alert('Heads up', 'Could not find your account.');
            return;
        }
        const amount = Number(selfCoinAmount);
        if (!Number.isFinite(amount) || amount <= 0) {
            Alert.alert('Invalid amount', 'Enter a coin amount greater than 0.');
            return;
        }

        let didSucceed = false;
        try {
            accountToolLockRef.current = true;
            setIsSavingAccountTool(true);
            const res = await fetch(apiUrl(`/crewuser/quickadd/${value._id}`), {
                method: 'PUT',
                headers: {
                    authorization: `bearer ${token}`,
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    coinincrease: amount,
                    history: {
                        date: new Date(),
                        action: 'Added',
                        amount,
                        comments: 'Quick Add from My Account',
                        who: 'from Crew Coin app',
                    },
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data?.message || 'Request failed');
            }

            didSucceed = true;
            setSelfCoinAmount('');
            setShowSelfCoinModal(false);

            // Immediate optimistic refresh for the account card.
            const fallbackBalance = Number(value?.balance || 0) + amount;
            setValue((prev) => ({
                ...prev,
                ...(data?.crewuser || {}),
                balance: Number(data?.crewuser?.balance ?? fallbackBalance),
            }));

            Alert.alert('Success', `${coinLabel(amount)} added to your account.`);

            // Best-effort server sync in case response payload is partial.
            fetch(apiUrl(`/crewuser/reload/${value._id}`), {
                method: 'GET',
                headers: {
                    authorization: `bearer ${token}`,
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
            })
                .then((r) => r.json())
                .then((u) => {
                    const fresh = Array.isArray(u) ? u[0] : u;
                    if (fresh?._id) {
                        setValue((prev) => ({ ...prev, ...fresh }));
                    }
                })
                .catch(() => null);

            loadAdminUsers().catch(() => null);
        } catch (err) {
            if (!didSucceed) {
                Alert.alert('Heads up', 'Could not add coins right now.');
            }
        } finally {
            accountToolLockRef.current = false;
            setIsSavingAccountTool(false);
        }
    }

    async function setMyBudget() {
        if (isSavingAccountTool || accountToolLockRef.current) return;
        if (!value?._id) {
            Alert.alert('Heads up', 'Could not find your account.');
            return;
        }
        const amount = Number(selfBudgetAmount);
        if (!Number.isFinite(amount) || amount < 0) {
            Alert.alert('Invalid budget', 'Enter a valid budget amount (0 or more).');
            return;
        }

        let didSucceed = false;
        try {
            accountToolLockRef.current = true;
            setIsSavingAccountTool(true);
            const res = await fetch(apiUrl(`/crewuser/addbudget/${value._id}`), {
                method: 'PUT',
                headers: {
                    authorization: `bearer ${token}`,
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    budgetAmount: amount,
                    budget: amount > 0,
                    history: {
                        date: new Date(),
                        action: 'Added monthly schedule of',
                        amount,
                        comments: 'Set Monthly Budget from My Account',
                        who: 'from Crew Coin app',
                    },
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data?.message || 'Request failed');
            }

            didSucceed = true;
            Alert.alert('Success', `Budget updated to ${coinLabel(amount)}.`);
            setShowSelfBudgetModal(false);
            setValue((prev) => ({
                ...prev,
                ...(data?.crewuser || {}),
                budgetAmount: Number(data?.crewuser?.budgetAmount ?? amount),
            }));

            fetch(apiUrl(`/crewuser/reload/${value._id}`), {
                method: 'GET',
                headers: {
                    authorization: `bearer ${token}`,
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
            })
                .then((r) => r.json())
                .then((u) => {
                    const fresh = Array.isArray(u) ? u[0] : u;
                    if (fresh?._id) {
                        setValue((prev) => ({ ...prev, ...fresh }));
                    }
                })
                .catch(() => null);

            loadAdminUsers().catch(() => null);
        } catch (err) {
            if (!didSucceed) {
                Alert.alert('Heads up', 'Could not set budget right now.');
            }
        } finally {
            accountToolLockRef.current = false;
            setIsSavingAccountTool(false);
        }
    }

    function askDeleteCrewUser(targetUser) {
        if (!targetUser?._id) return;
        Alert.alert(
            'Delete user?',
            `Delete ${targetUser.firstname || ''} ${targetUser.lastname || ''}? This cannot be undone.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Continue',
                    style: 'destructive',
                    onPress: () => {
                        Alert.alert(
                            'Final confirmation',
                            'Are you absolutely sure? This will permanently remove this account.',
                            [
                                { text: 'Cancel', style: 'cancel' },
                                {
                                    text: 'Delete User',
                                    style: 'destructive',
                                    onPress: () => deleteCrewUser(targetUser._id)
                                }
                            ]
                        );
                    }
                }
            ]
        );
    }

    async function deleteCrewUser(targetUserId) {
        try {
            const res = await fetch(apiUrl(`/crewuser/${targetUserId}`), {
                method: 'DELETE',
                headers: {
                    authorization: `bearer ${token}`,
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                }
            });
            const data = await res.json();
            if (data?.success) {
                if (selectedUserId === targetUserId) {
                    setSelectedUserId('');
                }
                Alert.alert('Deleted', 'User account removed.');
                loadAdminUsers();
            } else {
                Alert.alert('Heads up', 'Could not delete that user right now.');
            }
        } catch (err) {
            Alert.alert('Heads up', 'Could not delete that user right now.');
        }
    }

    async function toggleCrewAdmin(targetUser) {
        if (!targetUser?._id) return;

        const fullName = `${targetUser.firstname || ''} ${targetUser.lastname || ''}`.trim() || 'this user';
        const nextStateLabel = targetUser?.admin ? 'remove admin access from' : 'make';

        Alert.alert(
            'Confirm admin change',
            `Are you sure you want to ${nextStateLabel} ${fullName} an admin?\n\nHeads up: this action resets the user balance to 0 in the current backend logic.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Confirm',
                    onPress: async () => {
                        try {
                            const res = await fetch(apiUrl(`/crewuser/changeadmin/${targetUser._id}`), {
                                method: 'PUT',
                                headers: {
                                    authorization: `bearer ${token}`,
                                    Accept: 'application/json',
                                    'Content-Type': 'application/json',
                                },
                                body: JSON.stringify({
                                    admin: !!targetUser.admin,
                                }),
                            });
                            const data = await res.json();
                            if (data?.success) {
                                Alert.alert('Updated', `${fullName} admin status changed.`);
                                loadAdminUsers();
                            } else {
                                Alert.alert('Heads up', 'Could not change admin status right now.');
                            }
                        } catch (err) {
                            Alert.alert('Heads up', 'Could not change admin status right now.');
                        }
                    }
                }
            ]
        );
    }

    return (
        <>
            <Box
                shadow={7}
                mt="3"
                mb="2"
                my="1"
                pt="3"
                pb="3"
                style={styles.image2}
                width="99%"
                maxW="99%"
                rounded="lg"
                overflow="hidden"
                borderColor="gray.300"
                borderWidth="1"
                _dark={{
                    borderColor: "gray.900",
                    backgroundColor: "gray.900",
                }}
                _web={{
                    shadow: 2,
                    borderWidth: 0,
                }}
                _light={{
                    backgroundColor: "gray.50",
                }}
            >
                <Stack w="100%" p="3" space={3}>
                    <Center borderWidth="1" borderColor="gray.300" mb="5" backgroundColor="gray.200" borderTopRadius="10" borderBottomRadius="10">
                        <Heading p="1" textAlign="center" size="md" ml="-1">
                            My Account
                        </Heading>
                        
                    </Center>
                    <HStack space={2}>
                        <Heading size="sm" ml="-1">
                            Name:
                        </Heading>
                        <Heading size="sm" >
                            {value.firstname + " " + value.lastname}
                        </Heading>
                    </HStack>
                    <Divider />
                    <HStack space={2}>
                        <Heading size="sm" ml="-1">
                            Email:
                        </Heading>
                        <Heading size="sm" >
                            {value.username.substring(0, 25) + "..."}
                        </Heading>
                    </HStack>
                    <Divider />
                    <HStack space={2}>
                        <Heading size="sm" ml="-1">
                            Phone:
                        </Heading>
                        <Heading size="sm" >
                            {value.phone}
                        </Heading>
                    </HStack>
                    <Divider />
                    <HStack space={2}>
                        <Heading size="sm" ml="-1">
                            Organization:
                        </Heading>
                        <Heading size="sm" >
                            {value.organization}
                        </Heading>
                    </HStack>
                    <Divider />
                    <HStack space={2}>
                        <Heading size="sm" ml="-1">
                            Member Since:
                        </Heading>
                        <Heading size="sm" >
                            {moment(value.createdAt).format("MM/DD/YYYY")}
                        </Heading>
                    </HStack>
                    <Divider />
                    <HStack space={2}>
                        <Heading size="sm" ml="-1">
                            Portal ID:
                        </Heading>
                        <Heading size="sm" >
                            {value.portalId}
                        </Heading>
                    </HStack>
                    <Divider />
                    <HStack space={2}>
                        <Heading size="sm" ml="-1">
                            Account Balance:
                        </Heading>
                        <Heading size="sm" >
                            {superUser(value, value.balance)} Crew Coins
                        </Heading>
                    </HStack>
                    <Divider />
                    {value.admin ? (
                        <>
                            <HStack space={2}>
                                <Heading size="sm" ml="-1">
                                    Crew Coins in Circulation:
                                </Heading>
                                <Heading size="sm" >
                                    {coinLabel(circulationTotal)}
                                </Heading>
                            </HStack>
                            <Divider />
                        </>
                    ) : null}
                    <HStack space={2} alignItems="center" justifyContent="space-between">
                        <HStack space={2} alignItems="center">
                            <Heading size="sm" ml="-1">
                                Props (Lifetime):
                            </Heading>
                            <Heading size="sm" >
                                {propsStats.lifetime}
                            </Heading>
                        </HStack>
                        <TouchableOpacity onPress={() => setShowPropsModal(true)}>
                            <Badge colorScheme={propsTier.colorScheme} rounded="full" px="2.5" py="1">
                                <Text fontSize="xs" fontWeight="700">{propsTier.emoji} {propsTier.label}</Text>
                            </Badge>
                        </TouchableOpacity>
                    </HStack>
                    <Divider />
                    {value.admin ? (
                        <>
                            <HStack space={2}>
                                <Heading size="sm" ml="-1">
                                    Budget:
                                </Heading>
                                <Heading size="sm" >
                                    {coinLabel(value?.budgetAmount || 0)}
                                </Heading>
                            </HStack>
                            <Divider />
                        </>
                    ) : null}

                    <Box mt="2" p="3" borderWidth="1" borderColor="gray.300" borderRadius="12" bg="white">
                        <Heading size="sm" mb="3" color="gray.700">My Account Tools</Heading>

                        {value.admin ? (
                            <HStack space={2} mb="2">
                                <Button flex={1} bg="cyan.600" borderRadius="10" onPress={() => setShowSelfCoinModal(true)}>Add Coins</Button>
                                <Button flex={1} bg="amber.600" borderRadius="10" onPress={() => setShowSelfBudgetModal(true)}>Set Budget</Button>
                            </HStack>
                        ) : null}

                        <HStack space={2} mb="2">
                            <Button
                                flex={1}
                                bg="cyan.700"
                                borderRadius="10"
                                onPress={() => setShowPasswordModal(true)}
                            >
                                Change Password
                            </Button>
                            <Button
                                flex={1}
                                bg="coolGray.600"
                                borderRadius="10"
                                onPress={() => { navigation.navigate('Login') }}
                                isDisabled={false}
                            >
                                Log Out
                            </Button>
                        </HStack>

                        <HStack space={2}>
                            <Button flex={1} bg="yellow.500" borderRadius="10" onPress={showGettingStartedAgain}>Getting Started</Button>
                            <Button flex={1} colorScheme="danger" borderRadius="10" onPress={() => { askDeleteUser(value) }}>Delete Account</Button>
                        </HStack>

                        {value.admin ? (
                            <Button
                                mt="2"
                                bg="indigo.600"
                                borderRadius="10"
                                onPress={() => Linking.openURL('https://crewcoin.app/#/login')}
                            >
                                Analytics Dashboard
                            </Button>
                        ) : null}
                    </Box>

                    {value.admin ? (
                        <>
                            <Box mt="2" p="3" borderWidth="1" borderColor="gray.300" borderRadius="12" bg="white">
                                <HStack justifyContent="space-between" alignItems="center" mb="2">
                                    <Heading size="sm" color="gray.700">Admin Tools</Heading>
                                    <Button size="xs" bg="amber.500" borderRadius="8" onPress={loadAdminUsers} isDisabled={adminLoading}>
                                        Refresh
                                    </Button>
                                </HStack>

                                <TextInput
                                    value={adminSearch}
                                    onChangeText={setAdminSearch}
                                    placeholder="Search crew by name"
                                    placeholderTextColor="#9ca3af"
                                    style={styles.adminSearchInput}
                                />

                                {adminSearch.trim().length === 0 ? (
                                    <Text color="gray.500" fontSize="xs" mb="2">Start typing a name to search crew users.</Text>
                                ) : null}

                                <ScrollView style={{ maxHeight: 180 }}>
                                    {(filteredAdminUsers || []).map((user) => (
                                        <Box
                                            key={user._id}
                                            mb="2"
                                            p="2"
                                            borderWidth="1"
                                            borderRadius="8"
                                            borderColor={selectedUserId === user._id ? "amber.500" : "gray.200"}
                                            bg={selectedUserId === user._id ? "amber.50" : "white"}
                                        >
                                            <TouchableOpacity onPress={() => syncSelectedUserDefaults(user._id)}>
                                                <Text fontWeight="700">{`${user?.firstname || ''} ${user?.lastname || ''}`.trim() || 'Crew Member'}</Text>
                                                <Text fontSize="xs" color="gray.600">{user?.username || ''}</Text>
                                                <Text fontSize="xs" color="gray.700">Balance: {coinLabel(user?.balance || 0)} | Budget: {coinLabel(user?.budgetAmount || 0)}</Text>
                                            </TouchableOpacity>
                                            <HStack mt="2" alignItems="center" justifyContent="space-between">
                                                <HStack alignItems="center" space={2}>
                                                    <Text fontSize="xs" color="gray.700">Admin</Text>
                                                    <Switch
                                                        value={!!user?.admin}
                                                        onValueChange={() => toggleCrewAdmin(user)}
                                                        disabled={user?._id === value?._id}
                                                        trackColor={{ false: "#d1d5db", true: "#fbbf24" }}
                                                        thumbColor={user?.admin ? "#f59e0b" : "#f3f4f6"}
                                                    />
                                                </HStack>
                                                <Button
                                                    size="xs"
                                                    colorScheme="danger"
                                                    variant="outline"
                                                    onPress={() => askDeleteCrewUser(user)}
                                                    isDisabled={user?._id === value?._id}
                                                >
                                                    Delete User
                                                </Button>
                                            </HStack>
                                        </Box>
                                    ))}
                                    {!adminLoading && adminSearch.trim().length > 0 && filteredAdminUsers.length === 0 ? (
                                        <Text color="gray.500" fontSize="xs">No matching users.</Text>
                                    ) : null}
                                </ScrollView>

                                <Divider my="2" />
                            </Box>
                        </>
                    ) : null}

                    <Modal isOpen={showSelfCoinModal} onClose={() => setShowSelfCoinModal(false)}>
                        <Modal.Content>
                            <Modal.Header>Add Coins to My Account</Modal.Header>
                            <Modal.Body>
                                <TextInput
                                    value={selfCoinAmount}
                                    onChangeText={(text) => setSelfCoinAmount(text.replace(/[^0-9]/g, ''))}
                                    keyboardType="numeric"
                                    placeholder="Coins to add"
                                    placeholderTextColor="#9ca3af"
                                    style={styles.adminSearchInput}
                                />
                            </Modal.Body>
                            <Modal.Footer>
                                <Button variant="ghost" mr="2" onPress={() => setShowSelfCoinModal(false)}>Cancel</Button>
                                <Button bg="cyan.600" onPress={quickAddToMyAccount} isLoading={isSavingAccountTool} isDisabled={isSavingAccountTool}>Save</Button>
                            </Modal.Footer>
                        </Modal.Content>
                    </Modal>

                    <Modal isOpen={showSelfBudgetModal} onClose={() => setShowSelfBudgetModal(false)}>
                        <Modal.Content>
                            <Modal.Header>Set My Budget</Modal.Header>
                            <Modal.Body>
                                <TextInput
                                    value={selfBudgetAmount}
                                    onChangeText={(text) => setSelfBudgetAmount(text.replace(/[^0-9]/g, ''))}
                                    keyboardType="numeric"
                                    placeholder="Monthly budget"
                                    placeholderTextColor="#9ca3af"
                                    style={styles.adminSearchInput}
                                />
                            </Modal.Body>
                            <Modal.Footer>
                                <Button variant="ghost" mr="2" onPress={() => setShowSelfBudgetModal(false)}>Cancel</Button>
                                <Button bg="amber.600" onPress={setMyBudget} isLoading={isSavingAccountTool} isDisabled={isSavingAccountTool}>Save</Button>
                            </Modal.Footer>
                        </Modal.Content>
                    </Modal>

                    <Modal isOpen={showPropsModal} onClose={() => setShowPropsModal(false)}>
                        <Modal.Content>
                            <Modal.Header>Props Profile</Modal.Header>
                            <Modal.Body>
                                <VStack space={3}>
                                    <HStack justifyContent="space-between" alignItems="center">
                                        <Text color="coolGray.600">Lifetime Props</Text>
                                        <Heading size="md">{propsStats.lifetime}</Heading>
                                    </HStack>
                                    <HStack justifyContent="space-between" alignItems="center">
                                        <Text color="coolGray.600">Current Tier</Text>
                                        <Badge colorScheme={propsTier.colorScheme} rounded="full" px="2.5" py="1">
                                            <Text fontSize="xs" fontWeight="700">{propsTier.emoji} {propsTier.label}</Text>
                                        </Badge>
                                    </HStack>
                                    {propsTier.nextAt ? (
                                        <Text color="coolGray.700">
                                            {propsTier.nextAt - Number(propsStats.lifetime || 0)} more Props to reach the next tier.
                                        </Text>
                                    ) : (
                                        <Text color="emerald.700">Top tier unlocked. You’re in the Hall of Fame 👑</Text>
                                    )}
                                </VStack>
                            </Modal.Body>
                            <Modal.Footer>
                                <Button onPress={() => setShowPropsModal(false)}>Nice</Button>
                            </Modal.Footer>
                        </Modal.Content>
                    </Modal>

                    <Button shadow={2} mt="4" border="1" borderColor="gray.400" borderTopRadius="10" borderBottomRadius="10" backgroundColor="cyan.600"
                        style={value.admin ? { display: "none" } : { display: "flex" }}
                        onPress={() => Linking.openURL(`mailto:${email}
                        ?subject=Crew Coin Support`)}
                        title="support@crewcoin.app"
                        subject="CrewCoin Support"
                    >
                        <HStack space={2}>
                            <Ionicons name="mail-outline" color="#fff" size={22} />
                            <Heading size="md" color="#fff" >
                                Contact Administrator
                            </Heading>
                        </HStack>
                    </Button>
                    {/* moved into My Account Tools */}
                </Stack>
                <Center>
                    <Modal isOpen={showPasswordModal} onClose={() => setShowPasswordModal(false)}>
                        <Modal.Content>
                            <Modal.Header>Change Password</Modal.Header>
                            <Modal.Body>
                                {passwordForm()}
                            </Modal.Body>
                        </Modal.Content>
                    </Modal>
                    <Text mt="1" mb="3" color="coolGray.500" fontSize="xs">Version {Constants?.expoConfig?.version || 'dev'}</Text>
                </Center>
            </Box>
        </>
    )
}


const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    icon: {
        color: 'black',
        fontSize: 16,
        fontWeight: 'bold',


    },
    balance: {
        fontSize: 25,
        width: '100%',
    },
    coin: {
        width: 200,
        resizeMode: 'contain',
        height: 50,
    },
    coingif: {
        size: '100%',
    },
    coingif: {
        width: 10,
    },
    image: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    image2: {
        flex: 1,
    },
    title: {
        width: 400,
        resizeMode: 'cover',
        marginTop: -100,
        marginBottom: -100,
        margin: -100,
    },
    header: {
        marginTop: '15%',
        marginLeft: '18%',
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        backgroundColor: '#fff',
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    border: {
        borderWidth: 1,
        padding: 5,
        borderRadius: 5,
        borderColor: 'lightgray',  
        width: 200,
        marginBottom: 10,
    },
    adminSearchInput: {
        borderWidth: 1,
        borderColor: '#d1d5db',
        borderRadius: 8,
        backgroundColor: '#fff',
        paddingHorizontal: 12,
        paddingVertical: Platform.OS === 'ios' ? 10 : 8,
        marginBottom: 8,
        color: '#111827',
    }
});









