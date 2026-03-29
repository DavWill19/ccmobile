import { StyleSheet, View, ImageBackground, TouchableOpacity, Alert, FlatList, RefreshControl, TextInput, ScrollView } from "react-native";
import { NativeBaseProvider, PresenceTransition, Image, Button, Input, Center, Text, Box, Heading, Header, Divider, Stack, HStack, VStack, AspectRatio, Spacer, Badge, Modal } from 'native-base';
import { Ionicons } from '@expo/vector-icons';
import posts from './sample2';
import { Component, useContext, useEffect, useState, useMemo, useCallback } from "react";
import { useIsFocused } from '@react-navigation/native';
import { UserContext } from "./UserContext";
import moment from "moment";
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { getStorage, ref, deleteObject } from "firebase/storage";
import * as SecureStore from 'expo-secure-store';
import { apiUrl, safeApi, getErrorMessage } from "../utils/apiClient";




export default function TabTwoScreen() {
  const { value, setValue } = useContext(UserContext);
  const [postData, setPost] = useState([]);
  const [postsData, setPosts] = useState([]);
  const [fullImageUri, setFullImageUri] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [userData, setUser] = useState([]);
  const [token2, setToken] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [disable, setDisable] = useState(false);
  // likes/views use optimistic UI updates
  const isFocused = useIsFocused();

  const wait = (timeout) => {
    return new Promise(resolve => setTimeout(resolve, timeout));
  }


  const onRefresh = useCallback(() => {
    setRefreshing(true);
    wait(100).then(() => setRefreshing(false),

      fetch(apiUrl(`/announcements/${value.portalId}`), {
        method: "GET",
        headers: {
          authorization: "jwt",          Accept: "application/json",
          "Content-Type": "application/json",        },
      })

        .then(res => res.json())
        .then(res => {
          if (res.success) {
            if (res.announcements === postsData) {
              return null;
            } else {
              setPosts(res.announcements);
            }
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
        )

    )
    if (value.newAnnouncement) {
      fetch(apiUrl(`/crewuser/alert/${value._id}`), {
        method: "PUT",
        headers: {
          //bearer token
          authorization: `bearer ${token2}`,
          Accept: "application/json",
          "Content-Type": "application/json",        },
        body: JSON.stringify({
          "newStoreItem": value.newStoreItem,
          "newTransaction": value.newTransaction,
          "newAnnouncement": false,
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

  async function getValueFor(key) {
    let result = await SecureStore.getItemAsync(key);
    if (result) {
      setToken(result);
    } else {
      console.log('No values stored under that key.');
    }
  }

  const triggerPushNotificationHandler = (tokenOrTokens, title, body) => {
    const tokens = Array.isArray(tokenOrTokens) ? tokenOrTokens : [tokenOrTokens];
    const validTokens = tokens.filter((t) => typeof t === 'string' && t.length > 0);

    if (!validTokens.length) return;

    validTokens.forEach((token) => {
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
      }).catch(() => {});
    });
  }

  useEffect(() => {
    getValueFor('token');

    safeApi(`/announcements/${value.portalId}`, {
      method: "GET",
      headers: {
        authorization: "jwt",
      },
    })
      .then((result) => {
        if (result.ok && result.data?.success) {
          setPosts(result.data.announcements || []);
        }
      })
      .catch(err => console.log(err));

    safeApi(`/crewuser/${value.portalId}`, {
      method: "GET",
      headers: {
        authorization: "jwt",
      },
    })
      .then((result) => {
        if (result.ok && result.data) {
          setUser(result.data);
        }
      })
      .catch(err => console.log(err));
  }, [value.portalId]);

  useEffect(() => {
    if (!isFocused || !value.newAnnouncement || !value._id) return;

    safeApi(`/crewuser/alert/${value._id}`, {
      method: "PUT",
      headers: {
        authorization: token2 ? `bearer ${token2}` : "jwt",
      },
      body: {
        "newStoreItem": value.newStoreItem,
        "newTransaction": value.newTransaction,
        "newAnnouncement": false,
      },
    })
      .then((result) => {
        if (result.ok && result.data?.success) {
          setValue(result.data.crewuser);
        }
      })
      .catch(err => console.log(err));
  }, [isFocused, value.newAnnouncement, value._id, value.newStoreItem, value.newTransaction, token2]);

  useEffect(() => {
    if (!isFocused) return;

    const currentViewerName = `${value?.firstname || ''} ${value?.lastname || ''}`.trim();
    if (!currentViewerName) return;

    const normalizedPosts = (Array.isArray(postsData) ? postsData.flat() : []).filter(Boolean);
    const unseenPosts = normalizedPosts.filter((item) => {
      const rawViews = Array.isArray(item?.views) ? item.views : [];
      return !rawViews.includes(currentViewerName);
    });

    if (!unseenPosts.length) return;

    setPosts((prev) => {
      const normalized = (Array.isArray(prev) ? prev.flat() : []).filter(Boolean);
      return normalized.map((post) => {
        const shouldMark = unseenPosts.some((p) => p?._id === post?._id);
        if (!shouldMark) return post;
        const existingViews = Array.isArray(post?.views) ? post.views : [];
        return existingViews.includes(currentViewerName)
          ? post
          : { ...post, views: [...existingViews, currentViewerName] };
      });
    });

    unseenPosts.forEach((item) => {
      if (!item?._id) return;
      fetch(apiUrl(`/announcements/views`), {
        method: "PUT",
        headers: {
          authorization: "jwt",
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          "prizeId": item._id,
          "userId": currentViewerName,
        }),
      }).catch((err) => console.log(err));
    });
  }, [isFocused, postsData, value?.firstname, value?.lastname]);

  function Post() {
    const [postData, setPost] = useState({ imageUrl: "" });
    const imageUrl = postData.imageUrl;
    const [textData, setText] = useState({ title: "", announcement: "" });
    console.log("post rendered")

    function Spinner() {
      return null;
    }

    function handlePost() {
      if (!token2) {
        Alert.alert("Session needed", "Please log in again before posting announcements.");
        return;
      }

      const users = Array.isArray(userData) ? userData : [];
      const usersPushtoken = users
        .filter((el) => el?.username !== value?.username)
        .map((el) => el?.pushToken)
        .filter((token) => typeof token === 'string' && token.length > 0);

      if (!textData.title || !textData.announcement) {
        setIsLoading(false);
        setDisable(false);
        Alert.alert("Quick heads up", "Please add both a title and announcement message ✍️");
      } else {
        setIsLoading(true);
        if (postData.imageUrl) {
          const uploadAndPost = async () => {
            try {
              const url = postData.imageBase64 ? `data:image/jpeg;base64,${postData.imageBase64}` : "";

              const result = await safeApi(`/announcements`, {
                method: "POST",
                headers: {
                  authorization: "jwt",
                },
                body: {
                  "title": textData.title,
                  "description": textData.announcement,
                  ...(url ? { "image": url } : {}),
                  "portalId": value.portalId,
                },
              });

              if (result.ok && result.data?.success) {
                const res = result.data;
                const createdAnnouncement = res.announcement || (Array.isArray(res.announcements) ? res.announcements[0] : res.announcements);
                triggerPushNotificationHandler(usersPushtoken, `New Announcement: ${textData.title}`, textData.announcement);
                if (createdAnnouncement) {
                  setPosts(prev => [...(Array.isArray(prev) ? prev.flat() : []), createdAnnouncement].filter(Boolean));
                }
                setPost({ imageUrl: "", imageBase64: "" });
                setText({ title: "", announcement: "" });
                Alert.alert("Nice!", "Your announcement is live.", [{ text: "OK", onPress: () => console.log("OK Pressed") }]);
              } else {
                Alert.alert("Hmm, that did not post", getErrorMessage(result.error, "Could not post the announcement right now."), [{ text: "OK", onPress: () => console.log("OK Pressed") }]);
              }
            } catch (error) {
              console.log(error);
              Alert.alert(`Connection hiccup`, getErrorMessage(error, "Please check your internet connection and try again."), [{ text: "OK", onPress: () => console.log("OK Pressed") }]);
            } finally {
              setIsLoading(false);
              setDisable(false);
            }
          };

          uploadAndPost();
        } else {
          safeApi(`/announcements`, {
            method: "POST",
            headers: {
              authorization: "jwt",
            },
            body: {
              "title": textData.title,
              "description": textData.announcement,
              "portalId": value.portalId,
            },
          })
            .then((result) => {
              if (result.ok && result.data?.success) {
                const res = result.data;
                const createdAnnouncement = res.announcement || (Array.isArray(res.announcements) ? res.announcements[0] : res.announcements);
                triggerPushNotificationHandler(usersPushtoken, `New Announcement: ${textData.title}`, textData.announcement);
                if (createdAnnouncement) {
                  setPosts(prev => [...(Array.isArray(prev) ? prev.flat() : []), createdAnnouncement].filter(Boolean));
                }
                setPost({ imageUrl: "", imageBase64: "" });
                setText({ title: "", announcement: "" });
                Alert.alert("Nice!", "Your announcement is live.", [{ text: "OK", onPress: () => console.log("OK Pressed") }]);
              } else {
                Alert.alert("Hmm, that did not post", getErrorMessage(result.error, "Could not post the announcement right now."), [{ text: "OK", onPress: () => console.log("OK Pressed") }]);
              }
            })
            .catch(err => {
              Alert.alert(`Connection hiccup`, getErrorMessage(err, "Please check your internet connection and try again."), [{ text: "OK", onPress: () => console.log("OK Pressed") }]);
            })
            .finally(() => {
              setIsLoading(false);
              setDisable(false);
            });
        }
      }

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
        console.log('Camera picker failed:', err);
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
        console.log('Gallery picker failed:', err);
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
          });
        }
      } catch (err) {
        console.log('Image processing failed:', err);
        Alert.alert('Image issue', 'Could not process that image. Please try another photo.');
      }
    }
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
          // <Image alt="temp" shadow={9} style={{ width: 300, height: 300, borderRadius: 5, }}
          //   source={{ uri: imageUrl }} resizeMode="contain" />
        )
      } else {
        return null;
      }
    }
    const memoizedTempImage = useMemo(TempImage);

    if (value.admin) {
      return (
        <>
          {Spinner()}
          {/* <PresenceTransition visible initial={{
            opacity: 0
          }} animate={{
            opacity: 1,
            transition: {
              duration: 2500
            }
          }}> */}
          <Box
            shadow={2}
            mt="1"
            mb="1"
            pt="2"
            style={styles.image2}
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
              backgroundColor: "white",
            }}
          >
            <Stack w="100%" px="5" py="3" space={3}>
              <HStack space={4}>
                <Heading size="md" ml="-1" color="gray.700" >
                  New Announcement
                </Heading>
                <Spacer />
                <Center>
                  <TouchableOpacity onPress={() => { getImageFromCamera() }}>
                    <Image mt="4" alt="camera1" style={styles.image3} source={require('../assets/images/camera1.png')} resizeMode="contain" />
                  </TouchableOpacity>
                </Center>
                <Center>
                  <TouchableOpacity onPress={() => { getImageFromGallery() }}>
                    <Image mt="4" alt="camera2" style={styles.image4} source={require('../assets/images/camera.png')} resizeMode="contain" />
                  </TouchableOpacity>
                </Center>
              </HStack>
              <Center>
                {memoizedTempImage}
              </Center>
              <TextInput style={styles.border} value={textData.title ?? ""} onChangeText={(value) => setText({ ...textData, title: value })} placeholder="Title" placeholderTextColor="#6b7280" />
              <TextInput style={styles.border} multiline={true} value={textData.announcement ?? ""} onChangeText={(value) => setText({ ...textData, announcement: value })} placeholder="Announcement" placeholderTextColor="#6b7280" />
              <Button
                disabled={disable || isLoading}
                backgroundColor="cyan.500"
                shadow={3}
                onPress={() => { setDisable(true); handlePost() }}
                _text={{ color: "white", fontWeight: "600" }}
              >
                {isLoading ? "Posting Announcement..." : "Post"}
              </Button>
              {isLoading ? (
                <Text fontSize="xs" color="coolGray.600" textAlign="center">
                  Hang tight — this can take a few seconds on larger images.
                </Text>
              ) : null}
            </Stack>
          </Box>
          {/* </PresenceTransition> */}
        </>

      )
    } else {
      return null
    }
  }

  const renderPosts = () => {
    console.log("posts rendered")
    const normalizedPosts = (Array.isArray(postsData) ? postsData : [])
      .flat()
      .filter((p) => p && typeof p === 'object');

    const sortedPosts = normalizedPosts.sort((a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0));

    function deleteButton(posts) {
      if (value.admin) {
        return (
          <Button py="2" px="3" shadow={2} colorScheme="danger" onPress={() => {
            Alert.alert(
              "Remove Post",
              "Are you sure you want to remove this post?",
              [
                {
                  text: "No",
                  onPress: () => console.log("Cancel Pressed"),
                  style: "cancel"
                },
                {
                  text: "Yes", onPress: () => {
                    deletePost(posts)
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
    function views(item) {
      const viewCount = getActiveViews(item).length;
      return `${viewCount} Views`;
    }
    function deletePost(posts) {

      const storage = getStorage();
      var postRef = ref(storage, posts.image);
      // Delete the file
      if (posts.image) {
        deleteObject(postRef).then(() => {
          // File deleted successfully
        }).catch((error) => {
          // Uh-oh, an error occurred!
        });

        fetch(apiUrl(`/announcements/delete/${posts._id}`), {
          method: "DELETE",
          headers: {
            authorization: "jwt",            Accept: "application/json",
            "Content-Type": "application/json",          },
          body: JSON.stringify({
            "post": posts._id
          }),
        })

          .then(res => res.json())
          .then(res => {
            if (res.success) {
              const deletedId = res.postId || res._id || posts._id;
              setPosts(prev => (Array.isArray(prev) ? prev.flat() : []).filter(post => post && post._id !== deletedId))
              setValue({ ...value, posts: res.posts })
              Alert.alert(
                "Post",
                `Removed!`,
                [
                  { text: "OK", onPress: () => console.log("OK Pressed") }
                ]
              );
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
          );
      } else {
        fetch(apiUrl(`/announcements/delete/${posts._id}`), {
          method: "DELETE",
          headers: {
            authorization: "jwt",            Accept: "application/json",
            "Content-Type": "application/json",          },
          body: JSON.stringify({
            "post": posts._id
          }),
        })

          .then(res => res.json())
          .then(res => {
            if (res.success) {
              const deletedId = res.postId || res._id || posts._id;
              setPosts(prev => (Array.isArray(prev) ? prev.flat() : []).filter(post => post && post._id !== deletedId))
              setValue({ ...value, posts: res.posts })
              Alert.alert(
                "Post",
                `Removed!`,
                [
                  { text: "OK", onPress: () => console.log("OK Pressed") }
                ]
              );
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
          );
      }
    }
    const currentViewerName = `${value.firstname} ${value.lastname}`;
    const activeCrewNames = new Set((Array.isArray(userData) ? userData : []).map((u) => `${u.firstname} ${u.lastname}`));

    function getActiveViews(item) {
      const rawViews = Array.isArray(item?.views) ? item.views : [];
      return rawViews.filter((viewer) => activeCrewNames.has(viewer));
    }

    function markPostViewed(item) {
      if (!item?._id || !currentViewerName) return;

      const activeViews = getActiveViews(item);
      if (activeViews.includes(currentViewerName)) return;

      // Optimistic UI update so view count updates instantly.
      setPosts((prev) => {
        const normalized = (Array.isArray(prev) ? prev.flat() : []).filter(Boolean);
        return normalized.map((post) => {
          if (post?._id !== item._id) return post;
          const existingViews = Array.isArray(post.views) ? post.views : [];
          return {
            ...post,
            views: existingViews.includes(currentViewerName)
              ? existingViews
              : [...existingViews, currentViewerName],
          };
        });
      });

      fetch(apiUrl(`/announcements/views`), {
        method: "PUT",
        headers: {
          authorization: "jwt",
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          "prizeId": item._id,
          "userId": currentViewerName,
        }),
      })
        .then(res => res.json())
        .then(res => {
          if (!res.success) {
            console.log("view update failed");
          }
        })
        .catch(err => {
          console.log(err);
        });
    }
    function likeItem(item) {
      const currentUser = `${value.firstname} ${value.lastname}`;

      // Optimistic UI update: make the heart turn red immediately.
      setPosts((prev) => {
        const normalized = (Array.isArray(prev) ? prev.flat() : []).filter(Boolean);
        return normalized.map((post) => {
          if (post?._id !== item?._id) return post;
          const existingLikes = Array.isArray(post.likes) ? post.likes : [];
          if (existingLikes.includes(currentUser)) return post;
          return {
            ...post,
            likes: [...existingLikes, currentUser],
          };
        });
      });

      fetch(apiUrl(`/announcements/likes`), {
        method: "PUT",
        headers: {
          authorization: "jwt",
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          "prizeId": item._id,
          "user": currentUser,
        }),
      })
        .then(res => res.json())
        .then(res => {
          if (!res.success) {
            // Roll back optimistic like if backend rejects it.
            setPosts((prev) => {
              const normalized = (Array.isArray(prev) ? prev.flat() : []).filter(Boolean);
              return normalized.map((post) => {
                if (post?._id !== item?._id) return post;
                const existingLikes = Array.isArray(post.likes) ? post.likes : [];
                return {
                  ...post,
                  likes: existingLikes.filter((name) => name !== currentUser),
                };
              });
            });
            Alert.alert("Like not saved", "Could not save your like. Please try again.");
          }
        })
        .catch(err => {
          console.log(err);
          // Roll back optimistic like on network errors.
          setPosts((prev) => {
            const normalized = (Array.isArray(prev) ? prev.flat() : []).filter(Boolean);
            return normalized.map((post) => {
              if (post?._id !== item?._id) return post;
              const existingLikes = Array.isArray(post.likes) ? post.likes : [];
              return {
                ...post,
                likes: existingLikes.filter((name) => name !== currentUser),
              };
            });
          });
          Alert.alert("Connection hiccup", "Could not save your like. Please try again.");
        });
    }

    function unLikeItem(item) {
      const currentUser = `${value.firstname} ${value.lastname}`;

      // Optimistic UI update: remove like immediately.
      setPosts((prev) => {
        const normalized = (Array.isArray(prev) ? prev.flat() : []).filter(Boolean);
        return normalized.map((post) => {
          if (post?._id !== item?._id) return post;
          const existingLikes = Array.isArray(post.likes) ? post.likes : [];
          return {
            ...post,
            likes: existingLikes.filter((name) => name !== currentUser),
          };
        });
      });

      fetch(apiUrl(`/announcements/unlikes`), {
        method: "PUT",
        headers: {
          authorization: "jwt",
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          "prizeId": item._id,
          "user": currentUser,
        }),
      })
        .then(res => res.json())
        .then(res => {
          if (!res.success) {
            // Roll back optimistic unlike if backend rejects it.
            setPosts((prev) => {
              const normalized = (Array.isArray(prev) ? prev.flat() : []).filter(Boolean);
              return normalized.map((post) => {
                if (post?._id !== item?._id) return post;
                const existingLikes = Array.isArray(post.likes) ? post.likes : [];
                if (existingLikes.includes(currentUser)) return post;
                return {
                  ...post,
                  likes: [...existingLikes, currentUser],
                };
              });
            });
            Alert.alert("Unlike not saved", "Could not update your like. Please try again.");
          }
        })
        .catch(err => {
          console.log(err);
          // Roll back optimistic unlike on network errors.
          setPosts((prev) => {
            const normalized = (Array.isArray(prev) ? prev.flat() : []).filter(Boolean);
            return normalized.map((post) => {
              if (post?._id !== item?._id) return post;
              const existingLikes = Array.isArray(post.likes) ? post.likes : [];
              if (existingLikes.includes(currentUser)) return post;
              return {
                ...post,
                likes: [...existingLikes, currentUser],
              };
            });
          });
          Alert.alert("Connection hiccup", "Could not update your like. Please try again.");
        });
    }


    function showImage(item) {
      if (item.image) {
        return (
          <TouchableOpacity activeOpacity={0.9} onPress={() => setFullImageUri(item.image)}>
            <Image
              borderColor="gray.200"
              width={350}
              alt="image"
              source={{ uri: item.image }}
              style={{ width: 370, height: 370, borderRadius: 5, resizeMode: 'contain' }}
            />
          </TouchableOpacity>
        )
      } else {
        return null;
      }
    }
    function showViewers(item) {
      const viewers = getActiveViews(item);

      if (viewers.length > 0) {
        Alert.alert(
          "Seen by",
          viewers.join(", "),
        );
      } else {
        Alert.alert("Seen by", "No active crew views yet.");
      }
    }
    function showLikers(item) {
      if (item.likes) {
        // list viewers
        let likers = item.likes.map((liker, index) => {
          return (" " + liker)
        })
        console.log(item.likes)
        Alert.alert(
          "❤️",
          `${likers} `,
        );
      } else {
        return (
          null
        )
      }
    }
    function likeButton(item) {
      if (item.likes && item.likes.includes(value.firstname + " " + value.lastname)) {
        return (
          <TouchableOpacity onPress={() => { unLikeItem(item) }} >
            <Ionicons mt={1} name="heart" size={28} color="#DC243C" />
          </TouchableOpacity>
        )
      } else {
        return (
          <TouchableOpacity onPress={() => { likeItem(item) }} >
            <Ionicons mt="2" name="heart-outline" size={28} color="#605D5D" />
          </TouchableOpacity>
        )
      }
    }
    function showLikes(item) {
      if (item.likes && item.likes.length > 0) {
        return `${item.likes.length}`;
      }
      return "";
    }
    return (
      <>
        <FlatList
          extraData={sortedPosts}
          refreshing={refreshing}
          onRefresh={onRefresh}
          data={sortedPosts}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item, index }) => {
            if (!item) return null;
            return <Box
              pt="5"
              shadow={2}
              style={styles.image2}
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
                backgroundColor: "white",
              }}
            >
              <Stack>
                <Center>
                  <Heading size="lg" color="gray.700">
                    {item.title || "Announcement"}
                  </Heading>
                </Center>
              </Stack>
              <Box pt="2">
                {showImage(item)}

              </Box>
              <Stack w="94%" p="1" space={3}>
                {/* <Stack>
                    <Heading size="lg">
                      {item.title}
                    </Heading>
                </Stack> */}
                <Divider />
                <Text fontWeight="400" fontSize={17}>
                  {item.description || ""}
                </Text>
                <Divider />
                <HStack alignItems="center" space={2} justifyContent="space-between">
                  <HStack alignItems="center">
                    <Text
                      color="yellow.600"
                      _dark={{
                        color: "warmGray.200",
                      }}
                      fontWeight="400"
                      bold="true"
                    >
                      {item.updatedAt ? moment(item.updatedAt).format("MM/DD/YYYY h:mma") : ""}
                    </Text>
                  </HStack>
                  {deleteButton(item)}
                </HStack>
                <Divider />
              </Stack>
              <HStack mb={2} width={"315"}>
                {likeButton(item)}
                <TouchableOpacity style={{ marginRight: "auto" }} onPress={() => { showLikers(item) }} >
                  <Text mb={0} fontSize={13} color="#6E6C6C" mt="1" ml="1">{showLikes(item)}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => { markPostViewed(item); showViewers(item) }} >
                  {/* <Ionicons pt="3" name="eye-outline" size={20} color="#6E6C6C" /> */}
                </TouchableOpacity>
                <TouchableOpacity onPress={() => { markPostViewed(item); showViewers(item) }} >
                  <Text fontSize={13} mt="1" color="#6E6C6C" ml="1">{views(item)}</Text>
                </TouchableOpacity>
              </HStack>
            </Box>;
          }}
          ListHeaderComponent={<Post />}
          keyExtractor={(item, idx) => item?._id || `${item?.updatedAt || 'post'}-${idx}`}
        />

        <Modal isOpen={!!fullImageUri} onClose={() => setFullImageUri("")} size="full">
          <Modal.Content maxWidth="100%" maxHeight="100%" bg="black" margin={0}>
            <Modal.Body p="0" bg="black">
              <TouchableOpacity
                onPress={() => setFullImageUri("")}
                style={{ position: 'absolute', top: 16, right: 16, zIndex: 999 }}
              >
                <Ionicons name="close-circle" size={32} color="#fff" />
              </TouchableOpacity>
              <ScrollView
                maximumZoomScale={4}
                minimumZoomScale={1}
                centerContent
                style={{ backgroundColor: 'black' }}
                contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}
              >
                <Image
                  alt="announcement-full"
                  source={{ uri: fullImageUri }}
                  style={{ width: '100%', height: 560, resizeMode: 'contain' }}
                />
              </ScrollView>
            </Modal.Body>
          </Modal.Content>
        </Modal>
      </>
    )

  }


  return (
    <View style={{ flex: 1 }}>
      <NativeBaseProvider>
        <AppBar />
        <ImageBackground
          imageStyle={{ opacity: 0.7 }}
          style={styles.image}
          source={require('../assets/images/splashbg2.png')}
          resizeMode="cover"
        >
          <View style={{ flex: 1, width: '100%' }}>
            {/* <PresenceTransition visible initial={{
              opacity: 0
            }} animate={{
              opacity: 1,
              transition: {
                duration: 1050
              }
            }}> */}
            {renderPosts()}
            {/* </PresenceTransition> */}
          </View>
        </ImageBackground>
      </NativeBaseProvider>
    </View>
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
          <Image alt="logo" style={styles.coin} source={require('../assets/images/crewcoinlogo.png')} />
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
  balance: {
    fontSize: 25,
    width: '100%',
  },
  coin: {
    width: 200,
    resizeMode: 'contain',
    height: 50,
    marginLeft: -21,
  },
  coin2: {
    width: 300,
    resizeMode: 'contain',
    height: 50,
    marginLeft: "-45%",
    marginRight: "-36%",
    marginTop: "-1%",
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
    resizeMode: 'contain',
  },
  image2: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: 450,
    resizeMode: 'cover',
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
    padding: 12,
    borderRadius: 12,
    borderColor: '#d1d5db',
    backgroundColor: '#ffffff',
    marginBottom: 8,
    marginLeft: 5,
    marginRight: 5,
  }
});





























