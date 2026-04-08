import { StyleSheet, ImageBackground, View, Alert, TouchableOpacity, KeyboardAvoidingView, TextInput, Platform, Keyboard } from "react-native";
import { NativeBaseProvider, Box, Container, Heading, Divider, AspectRatio, Stack, HStack, Text, Icon, VStack, Center, StatusBar, Button, Input } from 'native-base';
import { Ionicons } from '@expo/vector-icons';
import { FlatList, ScrollView } from "react-native-gesture-handler";
import prizes from './sample';
import Counter from "react-native-counters";
import { useNavigation } from '@react-navigation/native';
import { Component, useContext, useEffect } from "react";
import { UserContext } from "./UserContext";
import React from "react";
import * as SecureStore from 'expo-secure-store';
// removed stale reanimated import
import * as expoImage from 'expo-image'; // Import expo-image
import { apiUrl } from "../utils/apiClient";

export default function SendScreen() {
    const [formData, setData] = React.useState({});
    const { value, setValue } = useContext(UserContext);
    const [isLoading, setIsLoading] = React.useState(true);
    const [activeIndex, setActiveIndex] = React.useState(null);
    const [keyboardHeight, setKeyboardHeight] = React.useState(0);

    useEffect(() => {
      const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
      const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

      const showSub = Keyboard.addListener(showEvent, (e) => {
        setKeyboardHeight(e?.endCoordinates?.height || 0);
      });
      const hideSub = Keyboard.addListener(hideEvent, () => {
        setKeyboardHeight(0);
      });

      return () => {
        showSub?.remove?.();
        hideSub?.remove?.();
      };
    }, []);

    const toggleActive = (index) => {
        setActiveIndex(index);
      };
      const toggleActiveStyles = (index) => {
        if (index === activeIndex) {
          return 'current__events__hot-price disabled';
        } else {
          return 'current__events__hot-price';
        }
      };
    
      const toggleActiveStylesBtns = (index) => {
        if (index === activeIndex) {
          return 'gray';
        } else {
          return 'blue';
        }
      };
    function Spinner() {
        if (isLoading) {
            return (
                <expoImage.Image alt="spinner" source={require('../assets/images/genericspinner.gif')}
                    contentFit="contain"
                    style={{ marginTop: "-34%", width: '32%', height: '20%', justifyContent: "center", alignItems: "center", zIndex: 20000000, top: "49%" }} />
            )
        } else {
            return null;
        }
    }

    function admin() {
        if (value.admin) {
            return (
                <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingTop: 50, paddingBottom: 50 }}>
                    <Ionicons name="trash-sharp" size={16} color="gray" />
                    <Text style={{ marginLeft: 5, fontSize: 16, fontWeight: 'bold', color: 'gray' }}>Long Press Any User to Delete</Text>
                </View>
            )
        } else {
            return (
                null
            )
        }
    }

    function CoinShow() {
        const { value, setValue } = useContext(UserContext);
        const [userData, setUser] = React.useState([]);
        const [formData, setData] = React.useState({});
        const [token, setToken] = React.useState('');
        const navigation = useNavigation();

        async function getValueFor(key) {
            let result = await SecureStore.getItemAsync(key);
            if (result) {
                setToken(result);
            } else {
                console.log('No values stored under that key.');
            }
        }
        getValueFor('token');


        //delete user prompt
        function askDeleteUser(user) {
            if (value.admin) {
                Alert.alert(
                    'Delete User',
                    `Are you sure you want to delete ${user.firstname} ${user.lastname}? This action cannot be undone.`,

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
                    authorization: `bearer ${token}`,                    Accept: "application/json",
                    "Content-Type": "application/json",                }
            })

                .then(res => res.json())
                .then(res => {
                    if (res.success) {
                        reload();
                        Alert.alert(
                            'Success',
                            `${res.status}`,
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
                )
            fetch(apiUrl(`/crewuser/${value.portalId}`), {
                method: "GET",
                headers: {
                    authorization: `bearer ${token}`,                    Accept: "application/json",
                    "Content-Type": "application/json",                },
            })
                .then(res => res.json())
                .then(res => {
                    if (res) {
                        setUser(res);
                        let self = res.filter(user => user.username === value.username);
                        setValue(self[0]);
                    } else {
                        Alert.alert(
                            "Heads up",
                            "Please check your internet connection and try again.",
                            [

                                { text: "OK", onPress: () => console.log("OK Pressed") }
                            ]
                        )
                    }
                })
                .catch(err => {
                    console.log(err);
                }
                );
        }


        // function to set new user balance
        function reload() {
            fetch(apiUrl(`/crewuser/${value.portalId}`), {
                method: "GET",
                headers: {
                    authorization: `bearer ${token}`,                    Accept: "application/json",
                    "Content-Type": "application/json",                },
            })
                .then(res => res.json())
                .then(res => {
                    if (res) {
                        setUser(res);
                        let self = res.filter(user => user.username === value.username);
                        setValue(self[0]);
                        setIsLoading(false);

                    } else {
                        Alert.alert(
                            "Heads up",
                            "Please check your internet connection and try again.",
                            [

                                { text: "OK", onPress: () => console.log("OK Pressed") }
                            ]
                        )
                        setIsLoading(false);
                    }
                })
                .catch(err => {
                    console.log(err);
                }
                );

        }
        useEffect(() => {
            //get user data
            setIsLoading(true);
            fetch(apiUrl(`/crewuser/${value.portalId}`), {
                method: "GET",
                headers: {
                    authorization: `bearer ${token}`,                    Accept: "application/json",
                    "Content-Type": "application/json",                },
            })
                .then(res => res.json())
                .then(res => {
                    if (res) {
                        setUser(res);
                        let self = res.filter(user => user.username === value.username);
                        setValue(self[0]);
                        setIsLoading(false);

                    } else {
                        Alert.alert(
                            "Heads up",
                            "Please check your internet connection and try again.",
                            [

                                { text: "OK", onPress: () => console.log("OK Pressed") }
                            ]
                        )
                        setIsLoading(false);
                    }
                })
                .catch(err => {
                    console.log(err);
                }
                );

        }, []);
        //set users for send screen minus current user

        let user = userData.filter(el => el.username !== value.username);
        

        //map users list to send screen
        return (
            user.map((user, index) => {
                const userId = user._id;
                const username = user.username;
                var disabled = user.disabled;
                //send push notification
                const triggerPushNotificationHandler = (token, title, body) => {
                    fetch("https://exp.host/--/api/v2/push/send", {
                        method: "POST",
                        headers: {
                            Accept: "application/json",
                            "Accept-Encoding": "gzip,deflate",
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            to: token,
                            title,
                            body,
                        }),
                    })
                }
                function coin(cost) {
                    if (cost > 1) {
                        return (
                            `${cost} Crew Coins`
                        )
                    } else {
                        return (
                            `${cost} Crew Coin`
                        )
                    }
                }

                function handleReceive(navigation, user, formData, self, userId) {
                    const coinincrease = Number(formData[userId + username] || 0);
                    const isDeduction = coinincrease < 0;
                    const amount = coinincrease + user.balance;

                    disabled = true;
                    const newComment = () => {
                        if (formData[userId] == undefined) {
                            return "";
                        } else {
                            return formData[userId];
                        }

                    }
                    const comment = newComment();
                    setData({
                        ...formData,
                        [user._id + user.username]: coinincrease
                    })

                    if (isDeduction && !value.admin) {
                        Alert.alert("Admin only", "Only admins can deduct coins.");
                        return;
                    }

                    const secondAmount = isDeduction ? value.balance : value.balance - coinincrease;

                    if (coinincrease === 0) {
                        Alert.alert(
                            "Quick fix",
                            `Enter a coin amount. Use negative values for deductions (admin only).`,
                            [
                                { text: "OK", onPress: () => console.log("OK Pressed") }
                            ]
                        );
                        return;
                    }

                    if (!isDeduction && value.balance < coinincrease) {
                        Alert.alert(
                            "Almost there",
                            `You need a few more Crew Coins first. Current balance: ${value.balance}`,
                            [
                                {
                                    text: "Cancel",
                                    onPress: () => console.log("Cancel Pressed"),
                                    style: "cancel"
                                },
                                { text: "OK", onPress: () => console.log("OK Pressed") }
                            ]
                        );
                        return;
                    }

                    const submitTransaction = () => {
                        fetch(apiUrl(`/crewuser/send/${userId}`), {
                            method: "PUT",
                            headers: {
                                authorization: `bearer ${token}`,
                                Accept: "application/json",
                                "Content-Type": "application/json",
                            },
                            body: JSON.stringify({
                                "coinincrease": coinincrease,
                                "transactionType": isDeduction ? "deduction" : "reward",
                                "balance": secondAmount,
                                "balance2": amount,
                                "history": {
                                    "date": new Date(),
                                    "action": isDeduction ? "Deducted" : "Received",
                                    "amount": coinincrease,
                                    "balance": amount,
                                    "comments": comment,
                                    "who": `from ${value.firstname} ${value.lastname}`
                                },
                                "history2": {
                                    "date": new Date(),
                                    "action": isDeduction ? "Deducted" : "Sent",
                                    "amount": coinincrease,
                                    "balance": secondAmount,
                                    "comments": comment,
                                    "who": isDeduction ? `from ${user.firstname} ${user.lastname}` : `to ${user.firstname} ${user.lastname}`
                                },
                                "userId": value._id,
                            }),
                        })

                            .then(res => res.json())
                            .then(res => {
                                if (res.success) {
                                    if (!isDeduction) {
                                        const message = `${value.firstname} ${value.lastname} sent you ${coin(coinincrease)}!`;
                                        triggerPushNotificationHandler(user.pushToken, `Cha-Ching!`, message);
                                    }

                                    setData({ ...formData, [userId]: "", [userId + username]: 0 });
                                    reload();
                                    Alert.alert(
                                        isDeduction ? "Deduction saved" : "Boom — sent!",
                                        isDeduction
                                            ? `Deducted ${coin(Math.abs(coinincrease))} from ${user.firstname + " " + user.lastname}.`
                                            : `You sent ${coin(coinincrease)} to ${user.firstname + " " + user.lastname} 🙌`,
                                        [
                                            { text: "OK", onPress: () => console.log("OK Pressed") }
                                        ]
                                    );
                                } else {
                                    Alert.alert(
                                        `${res?.message || 'Request failed'}`,
                                        "Please check your internet connection and try again.",
                                        [
                                            { text: "OK", onPress: () => console.log("OK Pressed") }
                                        ]
                                    )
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
                    };

                    if (isDeduction) {
                        Alert.alert(
                            "Confirm deduction",
                            `Are you sure you want to deduct ${coin(Math.abs(coinincrease))} from ${user.firstname} ${user.lastname}?`,
                            [
                                { text: "Cancel", style: "cancel" },
                                { text: "Deduct", style: "destructive", onPress: submitTransaction }
                            ]
                        );
                        return;
                    }

                    submitTransaction();
                }
                function startFunc(data) {
                    if (data == undefined) {
                        return 0;
                    } else {
                        return (data + 0)
                    }

                }

                return (

                    <Box
                        key={user._id}
                        style={styles.userCard}
                        shadow={9}
                        mt="3"
                        maxW="380"
                        rounded="lg"
                        overflow="hidden"
                        borderColor="coolGray.200"
                        borderWidth="1"
                        _web={{
                            shadow: 2,
                            borderWidth: 0,
                        }}
                        _light={{
                            backgroundColor: "gray.50",
                        }}
                    >
                        <Stack>
                            <TouchableOpacity delayLongPress={2000} onLongPress={() => askDeleteUser(user)}>
                                <HStack display="flex" flexDirection="row" alignItems="center" w="100%" space={3} justifyContent="space-evenly">
                                    <Text
                                        width="40%"
                                        py="3"
                                        px="2"
                                        fontSize="lg"
                                        color="gray.600"
                                        fontWeight="600"
                                    >
                                        {user.firstname + " " + user.lastname}
                                    </Text>
                                    <HStack justifyContent="center">
                                        <Counter key={user._id} start={startFunc(0)} count={startFunc(formData[user._id + user.username])} min={value.admin ? -100 : 0} max={100} onChange={(e) => {

                                            setData({
                                                ...formData,
                                                [user._id + user.username]: e
                                            })
                                        }} />

                                        <Button ml="3"
                                        disabled={activeIndex === index}
                                            backgroundColor={activeIndex === index ? "gray.300" : "cyan.500"}
                                            onPress={() => {
                                                toggleActive(index);
                                                (handleReceive(navigation, user, formData, self, userId));
                                                disabled = true;


                                            }}>Send</Button>
                                    </HStack>
                                </HStack>
                            </TouchableOpacity>
                            <TextInput style={styles.border} id={user._id} value={formData[user._id]} placeholder="Comments" onChangeText={(text) => {
                                setData({
                                    ...formData,
                                    [user._id]: text
                                })
                            }} />
                        </Stack>
                    </Box>
                )
            })
        )
    }

    return (
        <NativeBaseProvider>
            <AppBar />
                <ImageBackground imageStyle=
                    {{ opacity: 0.2 }} style={styles.image2} source={require('../assets/images/splashbg2.png')} resizeMode="cover" >
                    {Spinner()}
                    <KeyboardAvoidingView
                      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                      keyboardVerticalOffset={0}
                      style={styles.container}
                    >
                    <ScrollView
                      contentContainerStyle={[styles.scrollContent, { paddingBottom: keyboardHeight + 24 }]}
                      keyboardShouldPersistTaps="handled"
                    >
                        {CoinShow(prizes)}
                        {admin()}

                    </ScrollView>
                    </KeyboardAvoidingView>
                </ImageBackground>
            <CardBalance />
        </NativeBaseProvider>
    );
}

function AppBar() {
    const navigation = useNavigation();

    return (
        <>
            <Box safeAreaTop backgroundColor="#f2f2f2" />
            <HStack borderColor="gray.300"
                borderWidth="1" bg='amber.300' py="2" px="1" alignItems='center'>
                <HStack space="4" alignItems='center'>
                    <Ionicons name="chevron-back-sharp" size={24} color="black" onPress={() => { navigation.navigate('Root'); }} />
                </HStack>


                <HStack bg='amber.300' px="1">
                    <Center><Heading size="lg" color="black">Send Coins</Heading></Center>
                </HStack>
            </HStack>
        </>
    )
}

function CardBalance() {
    const { value, setValue } = useContext(UserContext);

    function superUser(user, balance) {
        if (user.superUser) {
            return (
                <Ionicons name="infinite" color="#ffcc00" size={55} style={{ top: 1, right: 256, position: "absolute" }} />

            )
        } else {
            return balance
        }
    }
    return (
        <>
            <VStack borderColor="gray.300" borderWidth="1" bg='amber.300' px="3" py="2" mb="2" alignItems='center'>
                <Center>
                    <HStack alignItems="center" space={1}>
                        <Text style={styles.balanceLabel}>Coin Balance:</Text>
                        <Text style={styles.balanceValue}>{superUser(value, value.balance)}</Text>
                    </HStack>
                </Center>
            </VStack>
        </>
    )
}


const styles = StyleSheet.create({
    container: {
        flex: 1,
        width: '100%',
        alignItems: "stretch",
        justifyContent: "flex-start",
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 24,
    },
    icon: {
        color: 'black',
        fontSize: 16,
        fontWeight: 'bold',


    },
    gif: {
        width: 80,
        height: 80,
        marginTop: -30,
        marginLeft: -30,
    },
    balanceLabel: {
        color: '#282828',
        fontSize: 40,
        fontWeight: '900',
        lineHeight: 40,
        includeFontPadding: false,
        textAlignVertical: 'center',
        marginTop: 0,
        marginBottom: -4,
        fontFamily: Platform.OS === 'android' ? 'sans-serif-condensed' : 'Bebas Neue',
        textTransform: 'uppercase',
        transform: [{ scaleX: 0.9 }],
    },
    balanceValue: {
        color: '#282828',
        fontSize: 40,
        fontWeight: '900',
        lineHeight: 40,
        includeFontPadding: false,
        textAlignVertical: 'center',
        marginTop: 0,
        marginLeft: -8,
        marginBottom: -4,
        fontFamily: Platform.OS === 'android' ? 'sans-serif-condensed' : 'Bebas Neue',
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
    coinbalance: {
        zIndex: 2,
        resizeMode: 'contain',
        width: 210,
        marginTop: -72,
        marginBottom: -88,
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
        justifyContent: "center",
        alignItems: "center",
        width: '100%',
        height: '100%',
        marginBottom: 20,
        marginBottom: 5,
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
    BalanceBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        borderTopLeftRadius: 60,
        borderTopRightRadius: 60,
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    coin2: {
        width: 80,
        height: 50,
    },
    border: {
        borderWidth: 1,
        padding: 5,
        borderRadius: 5,
        borderColor: '#e8e5e5',
        marginBottom: 10,
        marginLeft: 10,
        marginRight: 10,  
    },
    userCard: {
        width: '96%',
        alignSelf: 'center',
        marginLeft: 0,
    }
});







