import { StyleSheet, View, ImageBackground, Image, TouchableOpacity, Alert, KeyboardAvoidingView, RefreshControl, Platform, Keyboard } from "react-native";
import { NativeBaseProvider, PresenceTransition, Box, Input, Heading, Divider, Stack, HStack, Text, VStack, Center, Button, Modal, Spacer, Badge } from 'native-base';
import { ScrollView, TextInput } from "react-native-gesture-handler";
import prizes from './sample';
import { useContext, useEffect, useMemo, useCallback, useState } from "react";
import { UserContext } from "./UserContext";
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import firebaseConfig from "../firebaseConfig.tsx";
import { initializeApp } from "firebase/app";
import { useIsFocused } from '@react-navigation/native';
import { getStorage, ref, deleteObject } from "firebase/storage";
import moment from "moment";
import * as SecureStore from 'expo-secure-store';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as expoImage from 'expo-image'; // Import expo-image
import { configureNotificationHandling, sendLocalNotification } from "../utils/notifications";
import { apiUrl } from "../utils/apiClient";


initializeApp(firebaseConfig);

export default function TabThreeScreen() {
  const { value, setValue } = useContext(UserContext);
  const [prizesData, setPrizes] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [userData, setUser] = useState([]);
  const [adminPushToken, setAdmin] = useState([]);
  const [token, setToken] = useState('');
  const navigation = useNavigation();
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showModal2, setShowModal2] = useState(false);
  const [prizeData, setPrize] = useState({});
  const [editForm, setEditForm] = useState({ _id: "", title: "", description: "", cost: "" });
  const [kbOffset, setKbOffset] = useState(0);
  const [disable, setDisable] = useState(false);
  const [myRequests, setMyRequests] = useState([]);


  const wait = (timeout) => {
    return new Promise(resolve => setTimeout(resolve, timeout));
  }

  function postImageThumb(prizes) {
    if (prizes.image) {
      return (
        <Image
          borderColor="gray.200"
          shadow={9}
          width={280}
          alt={prizes.createdAt}
          source={{ uri: prizes.image }}
          style={{ width: 280, height: 280, borderRadius: 5, resizeMode: 'contain' }}
        />
      )
    } else {
      return null;
    }
  }
  // use callback to prevent infinite loop


  const onRefresh = useCallback(() => {
    setRefreshing(true);
    wait(100).then(() => setRefreshing(false),
      fetch(apiUrl(`/store/${value.portalId}`), {
        method: "GET",
        headers: {
          authorization: `bearer ${token}`, Accept: "application/json",
          "Content-Type": "application/json",
        },
      })

        .then(res => res.json())
        .then(res => {
          if (res.success) {
            setPrizes(res.prizes);
          } else {
            Alert.alert(
              "Hmm, that did not work",
              `Heads up`,
              [
                { text: "OK", onPress: () => console.log("OK Pressed") }
              ]
            );
          }
        })
        .catch(err => {
          console.log(err);
        }
        )

    )
    if (value.newStoreItem) {
      fetch(apiUrl(`/crewuser/alert/${value._id}`), {
        method: "PUT",
        headers: {
          //bearer token
          authorization: `bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          "newStoreItem": false,
          "newTransaction": value.newTransaction,
          "newAnnouncement": value.newAnnouncement,
        }),
      })

        .then(res => res.json())
        .then(res => {
          if (res.success) {
            setValue(res.crewuser);
          } else {
            Alert.alert(
              `${err}`,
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
        });
    }

  })

  function getRequests() {
    const portalId = value.portalId;
    console.log(portalId)
    fetch(apiUrl(`/requests/${portalId}`), {
      method: "GET",
      headers: {
        authorization: `bearer ${token}`, Accept: "application/json",
        "Content-Type": "application/json",
      },
    })
      .then(res => res.json())
      .then(res => {
        if (res.success) {
          setMyRequests(res.requests);
          console.log(res);
        } else {
          Alert.alert(
            "Hmm, that did not work",
            `Heads up`,
            [
              { text: "OK", onPress: () => console.log("OK Pressed") }
            ]
          );
        }
      })
      .catch(err => {
        Alert.alert(
          `Heads up`,
          "Please check your internet connection and try again.",
          [

            { text: "OK", onPress: () => console.log("OK Pressed") }
          ]
        )
      }
      )
      .catch((error) => {
        Alert.alert(
          "Heads up",
          "Please log in again so we can keep going.",
          [
            { text: "OK", onPress: () => console.log("OK Pressed") }
          ]
        )
        navigation.navigate("Login");
      }
      )
  }

  async function getValueFor(key) {
    let result = await SecureStore.getItemAsync(key);
    if (result) {
      setToken(result);
    } else {
      console.log('No values stored under that key.');
    }
  }

  useEffect(() => {
    getValueFor('token');
  }, []);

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

  useEffect(() => {
    if (!token || !value?.portalId) return;

    getRequests();
    setIsLoading(true);
    configureNotificationHandling();
    //fetch user data
    fetch(apiUrl(`/crewuser/${value.portalId}`), {
      method: "GET",
      headers: {
        authorization: `bearer ${token}`, Accept: "application/json",
        "Content-Type": "application/json",
      },
    })
      .then(res => res.json())
      .then(res => {
        if (res) {
          if (res !== userData) {
            setUser(res);
            let self = res.filter(user => user.username === value.username);
            setValue(self[0]);
            const admin = res.filter(user => user.admin === true)
            const adminPush = admin.map(el => el.pushToken)
            setAdmin(adminPush);
          }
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

    // update alerts
    if (value.newStoreItem) {
      fetch(apiUrl(`/crewuser/alert/${value._id}`), {
        method: "PUT",
        headers: {
          //bearer token
          authorization: `bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          "newStoreItem": false,
          "newTransaction": value.newTransaction,
          "newAnnouncement": value.newAnnouncement,
        }),
      })

        .then(res => res.json())
        .then(res => {
          if (res.success) {
            setValue(res.crewuser);
          } else {
            Alert.alert(
              `${err}`,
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
        });
    }
  }, [token, value?.portalId, value?.newStoreItem, value?._id, value?.newTransaction, value?.newAnnouncement]);



  function Spinner() {
    return null;
  }

  function Example() {
    const [postData, setPost] = useState({});
    const imageUrl = postData.imageUrl;
    const [requestData, setRequest] = useState({});

    function handlePost(setPrizes) {
      if (!token) {
        Alert.alert("Session needed", "Please log in again before posting to the store.");
        return;
      }

      let user = userData.filter(el => el.username !== value.username && el.pushToken.length > 0);
      let usersPushtoken = user.map(el => el.pushToken);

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

      if (!postData.title || !postData.description || !postData.imageUrl || !postData.cost || Number.isInteger(parseInt(postData.cost)) === false) {
        Alert.alert("Quick heads up: add title, description, photo, and a numeric cost.");
      } else {
        setIsLoading(true);
        const uploadAndPostPrize = async () => {
          try {
            const url = postData.imageBase64 ? `data:image/jpeg;base64,${postData.imageBase64}` : "";

            const createRes = await fetch(apiUrl(`/store`), {
              method: "POST",
              headers: {
                authorization: "jwt", Accept: "application/json",
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                "title": postData.title,
                "description": postData.description,
                ...(url ? { "image": url } : {}),
                "portalId": value.portalId,
                "cost": postData.cost,
              }),
            });

            const res = await createRes.json();
            if (res.success) {
              triggerPushNotificationHandler(usersPushtoken, `New Store Item!`, `${postData.title} Cost: ${coin(postData.cost)}`);
              setPrizes(prizesData => [...prizesData, res.store]);
              Alert.alert("Nice!", `${res.store.title} is live in the store 🎉`, [{ text: "OK", onPress: () => console.log("OK Pressed") }]);
              setPost({ title: "", description: "", imageUrl: "", imageBase64: "", cost: "" });
            } else {
              Alert.alert("Hmm, that did not work", `Heads up`, [{ text: "OK", onPress: () => console.log("OK Pressed") }]);
            }
          } catch (error) {
            Alert.alert("Connection hiccup", "Could not post to store right now. Please try again.", [{ text: "OK", onPress: () => console.log("OK Pressed") }]);
          } finally {
            setIsLoading(false);
            setDisable(false);
          }
        };

        uploadAndPostPrize();
      }

    }

    function handleRequest() {
      if (requestData.title || requestData.description) {
        setIsLoading(true);
        const portalId = value.portalId;
        fetch(apiUrl(`/requests/${portalId}`), {
          method: "POST",
          headers: {
            authorization: `bearer ${token}`, Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            "title": `${value.firstname} ${value.lastname} requests: ${requestData.title}`,
            "description": requestData.description,
            "portalId": value.portalId,
          }),
        })

          .then(res => res.json())
          .then(res => {
            if (res.success) {
              triggerPushNotificationHandler(adminPushToken, `New Store Request!`, `${requestData.title} from: ${value.firstname} ${value.lastname}`);
              Alert.alert(
                "Thank you!",
                `Your request is in � nice work.`,
                [
                  { text: "OK", onPress: () => console.log("OK Pressed") }
                ]
              );
              setRequest({ title: "", description: "" });
            } else {
              Alert.alert(
                "Hmm, that did not work",
                `Heads up`,
                [
                  { text: "OK", onPress: () => console.log("OK Pressed") }
                ]
              );
            }
          })
          .catch(err => {
            Alert.alert(
              `${err}`,
              "Please check your internet connection and try again.",
              [

                { text: "OK", onPress: () => console.log("OK Pressed") }
              ]
            )
          }
          );
        setDisable(false);
        setIsLoading(false);
      }
      else {
        Alert.alert(
          "Quick heads up: please fill in all fields.",
          "",
          [
            { text: "OK", onPress: () => console.log("OK Pressed") }
          ]
        );
      }
      setDisable(false);
    }

    function viewedRequest() {
      fetch(apiUrl(`/requests/${value.portalId}`), {
        method: "PUT",
        headers: {
          authorization: "jwt",
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          "user": `${value.firstname} ${value.lastname}`,

        }),
      })

        .then(res => res.json())
        .then(res => {
          if (res.success) {
            setMyRequests(res.requests)
            console.log("success- updated views")
          } else {
            console.log("error")
          }
        })
        .catch(err => {
          console.log(err)
        });
    }





    let getImageFromCamera = async () => {
      try {
        const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();

        if (cameraPermission.status !== 'granted') {
          Alert.alert("Quick permission check", "Please allow camera access to add an image.");
          return;
        }

        const capturedImage = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: false,
          quality: 0.8,
          base64: true,
        });

        const pickedUri = capturedImage?.assets?.[0]?.uri;
        const pickedBase64 = capturedImage?.assets?.[0]?.base64;
        if (!capturedImage?.canceled && pickedUri) {
          processImage(pickedUri, pickedBase64);
        }
      } catch (err) {
        console.log('Store camera picker failed:', err);
        Alert.alert('Camera issue', 'Could not open camera right now. Please try again.');
      }
    }

    let getImageFromGallery = async () => {
      try {
        const capturedImage = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: false,
          quality: 0.8,
          selectionLimit: 1,
          base64: true,
        });

        const pickedUri = capturedImage?.assets?.[0]?.uri;
        const pickedBase64 = capturedImage?.assets?.[0]?.base64;
        if (!capturedImage?.canceled && pickedUri) {
          processImage(pickedUri, pickedBase64);
        }
      } catch (err) {
        console.log('Store gallery picker failed:', err);
        Alert.alert('Photos issue', 'Could not open photo library right now. Please try again.');
      }
    }
    let processImage = async (imgUri, pickedBase64) => {
      try {
        if (!imgUri) return;
        const processedImage = await ImageManipulator.manipulateAsync(imgUri,
          [{ resize: { width: 400 } }],
          { format: ImageManipulator.SaveFormat.JPEG, compress: 0.6, base64: true }
        );
        if (processedImage?.uri) {
          setPost({
            ...postData,
            imageUrl: processedImage.uri,
            imageBase64: processedImage.base64 || pickedBase64 || "",
            image: processedImage,
          });
        }
      } catch (err) {
        console.log('Store image processing failed:', err);
        Alert.alert('Image issue', 'Could not process that image. Please try another photo.');
      }
    }



    if (value.admin) {
      function TempImage() {
        if (imageUrl) {
          return (
            <View>
              <TouchableOpacity style={{ zIndex: 999, marginTop: 6, marginBottom: -31, }}
                onPress={() => { setPost({ ...postData, imageUrl: "", imageBase64: "", image: "" }) }}
              >
                <Text shadow={9} style={{ color: "#9ca3af", fontSize: 24, marginLeft: 270, zIndex: 999, border: 1 }}>
                  <Ionicons name="close-circle" size={18} color="#9ca3af" />
                </Text>
              </TouchableOpacity>
              <Image alt="temp" style={{ width: 300, height: 300, borderRadius: 5 }}
                source={{ uri: imageUrl }} resizeMode="contain" />
            </View>
          )
        } else {
          return null;
        }
      }
      const memoizedTempImage = useMemo(TempImage);
      let sortedRequests = myRequests.sort(function (a, b) {
        // Turn your strings into dates, and then subtract them
        // to get a value that is either negative, positive, or zero.
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
      function newRequest() {
        const newRequests = myRequests.filter((item) => {
          return item.viewed.includes(value.firstname + " " + value.lastname) === false;
        }
        )
        return newRequests.length;
      }
      console.log(newRequest(), "new requests")
      return (

        <>
          {/* <PresenceTransition visible initial={{
            opacity: 0
          }} animate={{
            opacity: 1,
            transition: {
              duration: 2500
            }
          }}> */}
          {/* modal style box for requests */}
          <Box
            style={showModal2 ? { display: "flex" } : { display: "none" }}
            position="absolute"
            top={0}
            mx="auto"
            my="0"
            mb="2"
            pt="2"
            rounded="lg"
            backgroundColor="gray.100"
            width={"100%"}
            height={"140%"}
            zIndex={999}
            borderWidth={1}
            borderColor="gray.400" // or "gray.300"
          >
            <Center>
              <Heading fontSize="xl"
                color="gray" mt="1">
                My Store Item Requests
              </Heading>
              <Divider mt="2" mb="2" width="20%" />
              <Text mb="2" color="gray" fontSize="xs" italic>
                (This is where your crew can request items for your store)
              </Text>
              <Divider />
              <Box position="absolute" top={"-30%"} right={0}>
                <TouchableOpacity onPress={() => { setShowModal2(false); }}>
                  <Button my="2" backgroundColor="light" onPress={() => { setShowModal2(false); }}>
                    <Ionicons name="close-circle" size={25} color="darkGray" />
                  </Button>
                </TouchableOpacity>
              </Box>
            </Center>
            <ScrollView mt="5" mb="5">
              {sortedRequests.map((request, index) => {


                return (
                  <Stack
                    p="4"
                    key={index}
                    shadow={2}
                    width={"100%"}
                    backgroundColor="gray.50"
                    mb=".35"

                  >
                    <Center>
                      <Heading size="sm" >
                        {request.title}
                      </Heading>
                      <Divider backgroundColor="gray.200" mt="2" mb="2" width="20%" />
                      <Text>
                        {request.description}
                      </Text>
                      <Divider backgroundColor="gray.200" mt="2" mb="2" width="100%" />
                      <HStack>
                        <Ionicons style={{ paddingRight: 5 }
                        } name="time-outline" size={16} color="black" />
                        <Text fontSize="12">
                          Requested: {moment(request.createdAt).format("MMMM Do YYYY, h:mm a")}
                        </Text>
                      </HStack>
                    </Center>
                  </Stack>
                )
              })}


            </ScrollView>
          </Box>
          <Box
            style={{ display: "none" }}
            mx="auto"
            my="0"
            mb="2"
            pt="2"
            rounded="lg"
            width={["99%", "99%", "99%", "99%"]}
          >
            <Center>
              {/* yellow dot */}
              <Ionicons name="chatbox-ellipses" color="#FF5733" size={20} style={newRequest() > 0 ? { display: "flex", top: 3, right: 69, position: "absolute", zIndex: 999 } : { display: "none" }} />
              <Button width="98%" backgroundColor="amber.500" shadow={3} onPress={() => { setShowModal2(true); viewedRequest(); }}>
                View My Store Item Requests
              </Button>
            </Center>
          </Box>
          <Box
            shadow={2}
            mx="auto"
            mt="0"
            mb="2"
            pt="2"
            style={styles.image2}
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
              borderWidth: 1,
            }}
            _light={{
              backgroundColor: "gray.50",
            }}
          >
            <Stack w="100%" p="4" space={3}>
              <HStack space={4}>
                <Heading size="md" >
                  Add New Store Item
                </Heading>
                <Spacer />
                <Center>
                  <TouchableOpacity onPress={() => { getImageFromCamera() }}>
                    <Image mt="4" style={styles.image3} source={require('../assets/images/camera1.png')} resizeMode="contain" />
                  </TouchableOpacity>
                </Center>
                <Center>
                  <TouchableOpacity onPress={() => { getImageFromGallery() }}>
                    <Image mt="4" style={styles.image4} source={require('../assets/images/camera.png')} resizeMode="contain" />
                  </TouchableOpacity>
                </Center>
              </HStack>
              <Center>
                {memoizedTempImage}
              </Center>
              <TextInput style={styles.border} value={postData.title} onChangeText={(value) => setPost({ ...postData, title: value })} placeholder="Title" placeholderTextColor="#6b7280" />
              <TextInput style={styles.border} value={postData.description} onChangeText={(value) => setPost({ ...postData, description: value })} placeholder="Description" placeholderTextColor="#6b7280" />
              <TextInput style={styles.border} value={postData.cost} onChangeText={(value) => setPost({ ...postData, cost: value.replace(/[^0-9]/g, '') })} placeholder="Price" placeholderTextColor="#6b7280" />

              <Button
                disabled={disable || isLoading}
                backgroundColor="cyan.500"
                shadow={3}
                onPress={() => { setDisable(true); handlePost(setPrizes) }}
              >
                {isLoading ? "Posting..." : "Post New Item"}
              </Button>
              {isLoading ? (
                <Text fontSize="xs" color="coolGray.600" textAlign="center">
                  Hang tight — we’re finishing the upload and making it live.
                </Text>
              ) : null}
            </Stack>
          </Box>
          <Box
            style={value.admin ? { display: "flex" } : { display: "none" }}
            mx="auto"
            my="0"
            mb="2"
            pt="2"
            rounded="lg"
            width={["99%", "99%", "99%", "99%"]}
          >
            <Center>
              {/* yellow dot */}
              <Ionicons name="chatbox-ellipses" color="#FF5733" size={20} style={newRequest() > 0 ? { display: "flex", top: 3, right: 69, position: "absolute", zIndex: 999 } : { display: "none" }} />
              <Button width="98%" backgroundColor="amber.500" shadow={3} onPress={() => { setShowModal2(true); viewedRequest(); }}>
                View My Store Item Requests
              </Button>
            </Center>
          </Box>
          {/* </PresenceTransition> */}
        </>
      )
    } else {
      return (
        <Box
          shadow={2}
          mx="auto"
          mt="2"
          mb="2"
          pt="2"
          style={styles.image2}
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
            borderWidth: 1,
          }}
          _light={{
            backgroundColor: "gray.50",
          }}
        >
          <Stack w="99%" p="4" space={3}>
            <VStack space={2}>
              <Center>
                <Heading size="md" >
                  {" "}
                  Suggest a New Store Item
                </Heading>
              </Center>
              <Spacer />
              <Center>
                <TextInput style={styles.border2} value={requestData.title} onChangeText={(value) => setRequest({ ...requestData, title: value })} placeholder="Requested Item" placeholderTextColor="#6b7280" />
                <TextInput style={styles.border2} mt="2" value={requestData.description} onChangeText={(value) => setRequest({ ...requestData, description: value })} placeholder="Description / URL" placeholderTextColor="#6b7280" />
                <Button mt="3" disabled={disable} backgroundColor="cyan.500" shadow={3} onPress={() => { setDisable(true); handleRequest() }}>
                  <Text color="white">
                    <Ionicons name="mail-outline" size={17} color="rgb(255, 255, 255)" /> Request Item
                  </Text>
                </Button>
                <Text color="#B0B0B0" mt="2" mx="auto" italic fontSize="xs">*Send a message to request new items for the store</Text>
              </Center>
            </VStack>
          </Stack>
        </Box>

      )
    }
  }

  const Prizes = () => {
    const { value, setValue } = useContext(UserContext);
    const [prizesData, setPrizes] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    useEffect(() => {

      fetch(apiUrl(`/store/${value.portalId}`), {
        method: "GET",
        headers: {
          authorization: `bearer ${token}`, Accept: "application/json",
          "Content-Type": "application/json",
        },
      })

        .then(res => res.json())
        .then(res => {
          if (res.success) {
            console.log(prizesData.length)
            if (res.prizes.length === prizeData.length) {
              return null;
            } else {
              setPrizes(res.prizes);
            }
          } else {
            Alert.alert(
              "Hmm, that did not work",
              `Heads up`,
              [
                { text: "OK", onPress: () => console.log("OK Pressed") }
              ]
            );
          }
        })
        .catch(err => {
          console.log(err);
          Alert.alert(
            `Heads up`,
            "Please check your internet connection and try again. You may need to login again",
            [
              { text: "OK", onPress: () => console.log("OK Pressed") }
            ]
          )
        }
        );
    }, []);

    const sortedPrizes = [...prizesData].sort(function (a, b) {
      // Turn your strings into dates, and then subtract them
      // to get a value that is either negative, positive, or zero.
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    const normalizedQuery = searchQuery.trim().toLowerCase();
    const filteredPrizes = normalizedQuery
      ? sortedPrizes.filter((prize) => {
        const title = (prize?.title || "").toLowerCase();
        const description = (prize?.description || "").toLowerCase();
        const cost = String(prize?.cost ?? "").toLowerCase();
        return title.includes(normalizedQuery)
          || description.includes(normalizedQuery)
          || cost.includes(normalizedQuery);
      })
      : sortedPrizes;

    function postImage(prizes) {
      if (prizes.image) {
        return (
          <Image
            borderColor="gray.200"
            shadow={9}
            width={350}
            alt={prizes.createdAt}
            source={{ uri: prizes.image }}
            style={{ width: 320, height: 320, borderRadius: 5, resizeMode: 'contain' }}
          />
        )
      } else {
        return null;
      }
    }



    function deleteButton(prize) {
      if (value.admin) {
        return (
          <Button py="2" px="3" shadow={2} colorScheme="danger" onPress={() => {
            Alert.alert(
              "Remove Prize",
              "Are you sure you want to remove this prize?",
              [
                {
                  text: "Cancel",
                  onPress: () => console.log("Cancel Pressed"),
                  style: "cancel"
                },
                {
                  text: "OK", onPress: () => {
                    deletePrize(prize)
                  }
                }
              ],
              { cancelable: false }
            );
          }}>
            <Ionicons name="remove-circle-outline" size={15} color="white" >
              <Text color="white"> Remove</Text>
            </Ionicons>
          </Button>
        )
      } else {
        return null;
      }
    }
    function buyButton(prize) {
      const amount = value.balance - prize.cost;

      function purchasePrize(prize) {
        if (value.balance >= prize.cost) {
          setIsLoading(true);

          fetch(apiUrl(`/crewuser/${value._id}`), {
            method: "PUT",
            headers: {
              authorization: `bearer ${token}`, Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              "email": value.username,
              "cost": prize.cost,
              "name": `${value.firstname} ${value.lastname}`,
              "balance": amount,
              "purchase": true,
              "portalId": value.portalId,
              "history": {
                "date": new Date(),
                "action": `Purchased ${prize.title} for`,
                "balance": amount,
                "userEmail": value.username,
                "prize": prize,
                "who": "",
                "amount": prize.cost,
                "comments": "Congratulations on your purchase!"

              }
            }),
          })
            .then(res => res.json())
            .then(res => {
              if (res.success) {
                triggerPushNotificationHandler(
                  adminPushToken,
                  `New Purchase from ${value.firstname} ${value.lastname}!`,
                  `${prize.title} Cost: ${coin(prize.cost)}`
                );
                const updatedBalance = (res.crewuser?.balance ?? amount);
                setValue({ ...value, balance: updatedBalance, newTransaction: true });

                sendLocalNotification(
                  "Purchase complete",
                  `${prize.title} purchased for ${coin(prize.cost)}`
                );

                setIsLoading(false);
                Alert.alert(
                  `${prize.title} purchased!`,
                  `Please see your manager for further details`,
                  [
                    {
                      text: "OK", onPress: () => {
                        console.log("OK Pressed")
                      }
                    }
                  ],
                  { cancelable: false }
                );
              } else {
                Alert.alert(
                  `${err}`,
                  "Please check your internet connection and try again.",
                  [

                    { text: "OK", onPress: () => console.log("OK Pressed") }
                  ]
                )
                setIsLoading(false);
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
        else {
          Alert.alert(
            `Insufficient Funds`,
            `Current balance: ${coin(value.balance)}.`,
            [
              {
                text: "OK", onPress: () => {
                  console.log("OK Pressed")
                }
              }
            ],
            { cancelable: false }
          );
        }
      }
      if (!value.admin) {
        return (
          <Button mb="2" onPress={() => {
            Alert.alert(
              "Purchase",
              `Are you sure you want to purchase this ${prize.title}?`,
              [
                {
                  text: "Cancel",
                  onPress: () => console.log("Cancel Pressed"),
                  style: "cancel"
                },
                {
                  text: "OK", onPress: () => {
                    purchasePrize(prize)
                  }
                }
              ],
              { cancelable: false }
            );
          }}>Buy Now</Button>
        )
      } else {
        return null;
      }
    }

    function deletePrize(prize) {
      const storage = getStorage();
      var prizeRef = ref(storage, prize.image);

      // Delete the file
      deleteObject(prizeRef).then(() => {
        // File deleted successfully
      }).catch((error) => {
        // Uh-oh, an error occurred!
      });

      fetch(apiUrl(`/store/${prize._id}`), {
        method: "DELETE",
        headers: {
          authorization: `bearer ${token}`, Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          "prizeId": prize._id
        }),
      })

        .then(res => res.json())
        .then(res => {
          if (res.success) {
            Alert.alert(
              "Prize",
              `Deleted`,
              [
                { text: "OK", onPress: () => console.log("OK Pressed") }
              ]
            );
            setPrizes(prizes => prizes.filter(prize => prize._id !== res.prizeId))
            setValue({ ...value, store: res.store })
          } else {
            Alert.alert(
              "Hmm, that did not work",
              `Heads up`,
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
    return (
      <>
        <Box px="1" pb="3" pt="1">
          <Input
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search store items"
            variant="outline"
            bg="white"
            color="black"
            borderColor="gray.300"
            borderRadius="5"
            placeholderTextColor="gray.500"
            _focus={{
              bg: "white",
              borderColor: "amber.500",
            }}
            _input={{
              color: "black",
              selectionColor: "#111827",
            }}
            size="md"
            InputLeftElement={<Ionicons name="search" size={16} color="#6b7280" style={{ marginLeft: 10 }} />}
            InputRightElement={
              searchQuery?.length ? (
                <TouchableOpacity onPress={() => setSearchQuery("")} style={{ paddingRight: 10 }}>
                  <Ionicons name="close-circle" size={18} color="#9ca3af" />
                </TouchableOpacity>
              ) : null
            }
          />
        </Box>

        {filteredPrizes.length === 0 ? (
          <Center py="4">
            <Text color="gray.500">No store items match your search.</Text>
          </Center>
        ) : (
          filteredPrizes.map(prize => {
            return (
              <Stack key={prize._id} style={showModal2 ? { display: "none" } : { display: "flex" }}>
                <Box
                  pt={3}
                  shadow={2}
                  style={styles.image5}
                  mb="1"
                  mx="auto"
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
                  <Box>
                    {postImage(prize)}
                  </Box>
                  <Stack w="330" p="2" space={3}>
                    <Stack>
                      <Heading fontSize={16} color="amber.700">
                        {prize.title}
                      </Heading>
                    </Stack>
                    <Divider />
                    <Text fontWeight="400" fontSize={14}>
                      {prize.description}
                    </Text>
                    <Divider />
                    <HStack alignItems="center" space={2} justifyContent="space-between">
                      <Text
                        fontWeight="500"
                        color="amber.600"
                        _dark={{
                          color: "amber.600",
                        }}
                        fontSize={16}
                      >
                        {coin(prize.cost)}
                      </Text>

                      {value.admin ? (
                        <HStack space={2} alignItems="center">
                          {editIcon(prize, setShowModal, setPrize, setEditForm)}
                          {deleteButton(prize)}
                        </HStack>
                      ) : (
                        buyButton(prize)
                      )}
                    </HStack>
                  </Stack>
                </Box>
              </Stack>
            )
          })
        )}
      </>
    )
  }

  function editIcon(prize, setShowModal, setPrize, setEditForm) {
    if (value.admin) {
      return (
        <Button py="2" px="3" size="sm" backgroundColor="cyan.500" onPress={() => { setPrize(prize); setEditForm({ _id: prize?._id || "", title: prize?.title || "", description: prize?.description || "", cost: String(prize?.cost ?? "") }); setShowModal(true) }}>
          <Ionicons name="create-outline" size={15} color="white" >
            <Text color="white"> Edit</Text>
          </Ionicons>
        </Button>
      )
    } else {
      return null;
    }
  }
  function updatePrize(prize) {
    fetch(apiUrl(`/store/${prize._id}`), {
      method: "Put",
      headers: {
        authorization: `bearer ${token}`, Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        "title": prize.title,
        "description": prize.description,
        "cost": prize.cost,
      }),
    })

      .then(res => res.json())
      .then(res => {
        if (res.success) {
          setPrizes(res.prizes);
        } else {
          console.log("Hmm, that did not work")
          Alert.alert(
            "Hmm, that did not work",
            `Heads up`,
            [
              { text: "OK", onPress: () => console.log("OK Pressed") }
            ]
          );
        }
      })
      .catch(err => {
        console.log(err)
      }
      );

  }



  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="height" enabled>
      <NativeBaseProvider>
        <AppBar />
        <ImageBackground imageStyle=
          {{ opacity: 0.6 }} alt="bg" style={styles.image2} source={require('../assets/images/splashbg2.png')} resizeMode="cover" >
          {Spinner()}
          <ScrollView
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
              />
            }>
            <Modal mx="auto" style={{ marginTop: '1%', width: "100%" }} isOpen={showModal} onClose={() => setShowModal(false)} avoidKeyboard>
              <Modal.Content style={{ marginTop: kbOffset }}>
                <Modal.Header bg='muted.100'>{prizeData?.title || 'Edit Store Item'}</Modal.Header>
                <Modal.Body>
                  <Box>
                    <Center>
                      {postImageThumb(prizeData)}
                    </Center>
                  </Box>
                  <Text mt="2">Item Title:</Text>
                  <TextInput
                    style={styles.border}
                    value={editForm.title}
                    onChangeText={(value) => setEditForm((prev) => ({ ...prev, title: value }))}
                    returnKeyType="next"
                    placeholder="Item Title"
                    placeholderTextColor="#6b7280"
                  />
                  <Text mt="2">Item Description:</Text>
                  <TextInput
                    style={styles.border}
                    value={editForm.description}
                    onChangeText={(value) => setEditForm((prev) => ({ ...prev, description: value }))}
                    returnKeyType="next"
                    placeholder="Item Description"
                    placeholderTextColor="#6b7280"
                  />
                  <Text mt="2">Item Cost:</Text>
                  <TextInput
                    style={styles.border}
                    value={editForm.cost}
                    onChangeText={(value) => setEditForm((prev) => ({ ...prev, cost: value.replace(/[^0-9]/g, '') }))}
                    keyboardType="number-pad"
                    returnKeyType="done"
                    placeholder="Item Cost"
                    placeholderTextColor="#6b7280"
                  />
                  <Divider mt="3" />
                </Modal.Body>
                <Modal.Footer>
                  <Button.Group mt={5} space={2}>
                    <Button backgroundColor="coolGray.200" _text={{ color: "coolGray.800" }} onPress={() => { setShowModal(false); }}>
                      Cancel
                    </Button>
                    <Button onPress={() => {
                      Keyboard.dismiss();
                      updatePrize({ title: editForm.title, description: editForm.description, cost: editForm.cost, _id: editForm._id });
                      setShowModal(false);
                    }}>
                      Save
                    </Button>
                  </Button.Group>
                </Modal.Footer>
              </Modal.Content>
            </Modal>
            <Example prizes={prizes} />
            <Prizes prizes={prizes} />
          </ScrollView>
        </ImageBackground>
        <CardBalance />
      </NativeBaseProvider>
    </KeyboardAvoidingView>
  );
}

function getLatestHeaderBadgeIcon(value) {
  const history = Array.isArray(value?.history) ? value.history : [];
  const earnedCoins = history.filter((i) => String(i?.action || '').toLowerCase().includes('received')).reduce((s, i) => s + (Number(i?.amount) || 0), 0);
  const purchases = history.filter((i) => String(i?.action || '').toLowerCase().includes('purchased')).length;
  const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
  const sentToCrew7DayCount = history.filter((i) => {
    const isSent = String(i?.action || '').toLowerCase().includes('sent');
    const d = new Date(i?.date || 0);
    return isSent && !Number.isNaN(d.getTime()) && d.getTime() >= sevenDaysAgo;
  }).length;
  const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  const activeDays = new Set(
    history
      .map((i) => new Date(i?.date || 0))
      .filter((d) => !Number.isNaN(d.getTime()) && d.getTime() >= thirtyDaysAgo)
      .map((d) => d.toISOString().slice(0, 10))
  ).size;

  const adminBadges = [
    { icon: 'paper-plane-outline', unlocked: sentToCrew7DayCount >= 1 },
    { icon: 'calendar-outline', unlocked: activeDays >= 7 },
  ];
  const crewBadges = [
    { icon: 'medal-outline', unlocked: earnedCoins >= 100 },
    { icon: 'trophy-outline', unlocked: earnedCoins >= 500 },
    { icon: 'flame-outline', unlocked: activeDays >= 7 },
    { icon: 'cart-outline', unlocked: purchases >= 1 },
  ];

  const latest = [...(value?.admin ? adminBadges : crewBadges)].reverse().find((b) => b.unlocked);
  return latest?.icon || null;
}

function AppBar() {
  const { value, setValue } = useContext(UserContext);
  const latestBadgeIcon = getLatestHeaderBadgeIcon(value);

  return (
    <>
      <Box safeAreaTop backgroundColor="#ffffff" />

      <HStack bg='white' px="5" py="2" justifyContent='space-between' alignItems='center' borderColor="gray.200"
        borderBottomWidth="1">
        <HStack space="4" alignItems='center'>
          <Image style={styles.coin} source={require('../assets/images/crewcoinlogo.png')} />
        </HStack>
        <HStack space="1" alignItems="center">
          {latestBadgeIcon ? (
            <Badge colorScheme="amber" rounded="full" px="2" py="0.5">
              <Ionicons name={latestBadgeIcon} size={16} color="#0284c7" />
            </Badge>
          ) : null}
          <Text px="1" style={styles.icon}>
            {value.firstname + " " + value.lastname}
          </Text>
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
        <Ionicons name="infinite" color="black" size={45} style={{ marginTop: 5, right: 256, position: "relative" }} />

      )
    } else {
      return balance
    }
  }
  return (

    <>
      <VStack borderColor="amber.400" borderWidth="1" bg='amber.300' px="3" pt="1.5" pb="1" alignItems='center'>
        <Center>
          <HStack alignItems="center" space={1}>
            <Text style={styles.balanceLabel}>COIN BALANCE:</Text>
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
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,

  },
  gif: {
    width: 80,
    height: 80,
    marginTop: -30,
    marginLeft: -30,
  },
    balanceLabel: {
        color: '#282828',
        fontSize: 34,
        fontWeight: '900',
        letterSpacing: -1.9,
        lineHeight: 34,
        includeFontPadding: false,
        textAlignVertical: 'center',
        marginTop: 2,
        fontFamily: Platform.OS === 'android' ? 'sans-serif-condensed' : 'System',
        textTransform: 'uppercase',
        transform: [{ scaleX: 0.9 }],
    },
    balanceValue: {
        color: '#282828',
        fontSize: 34,
        fontWeight: '900',
        lineHeight: 34,
        includeFontPadding: false,
        textAlignVertical: 'center',
        marginTop: 2,
        marginLeft: -8,
        fontFamily: Platform.OS === 'android' ? 'sans-serif-condensed' : 'System',
    },
  coin: {
    width: 200,
    resizeMode: 'contain',
    height: 50,
    marginLeft: -32,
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
    marginTop: -90,
    marginBottom: -110,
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
  image3: {
    width: 45,
    resizeMode: 'contain',
    marginBottom: -85,
    marginTop: -90,
  },
  image4: {
    width: 51,
    resizeMode: 'contain',
    marginBottom: -85,
    marginTop: -90,
  },

  image5: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: 450,
    resizeMode: 'cover',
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
  }
  ,
  border: {
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
    borderColor: '#d1d5db',
    backgroundColor: '#ffffff',
    marginBottom: 6,
    marginLeft: 5,
    marginRight: 5,
  },
  border2: {
    width: "95%",
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
    borderColor: '#d1d5db',
    backgroundColor: '#ffffff',
    marginTop: 8,
    marginLeft: 5,
    marginRight: 5,
  }
});


















