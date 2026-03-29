import { StyleSheet, ImageBackground, Image, FlatList, Alert, View } from "react-native";
import { NativeBaseProvider, Center, Text, Box, Heading, Divider, Stack, HStack, VStack } from 'native-base';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView } from "react-native-gesture-handler";
import { UserContext } from "./UserContext";
import { useContext, useEffect, useState } from "react";
import * as SecureStore from 'expo-secure-store';
import * as expoImage from 'expo-image';
import { apiUrl } from "../utils/apiClient";

export default function PurchaseScreen({ navigation }) {
  const [isLoading, setIsLoading] = useState(true);
  const { value, setValue } = useContext(UserContext);
  const [token, setToken] = useState('');
  const [userData, setData] = useState([]);

  useEffect(() => {
    SecureStore.getItemAsync('token').then((t) => setToken(t || '')).catch(() => {});
  }, []);

  useEffect(() => {
    if (!value?.portalId) return;

    fetch(apiUrl(`/crewuser/${value.portalId}`), {
      method: "GET",
      headers: {
        authorization: "jwt",
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    })
      .then(res => res.json())
      .then(res => {
        if (res) {
          setData(Array.isArray(res) ? res : []);
          const self = Array.isArray(res) ? res.find(user => user.username === value.username) : null;
          if (self) setValue(self);
        } else {
          Alert.alert("Heads up", "Please check your internet connection and try again.");
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [value?.portalId]);

  useEffect(() => {
    if (!value?.newTransaction || !value?._id || !token) return;

    fetch(apiUrl(`/crewuser/alert/${value._id}`), {
      method: "PUT",
      headers: {
        authorization: `bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        newStoreItem: value.newStoreItem,
        newTransaction: false,
        newAnnouncement: value.newAnnouncement,
      }),
    })
      .then(res => res.json())
      .then(res => {
        if (res?.success && res?.crewuser) setValue(res.crewuser);
      })
      .catch(() => {});
  }, [value?.newTransaction, value?._id, token]);

  function coin(cost) {
    return `${cost} Crew Coin${cost > 1 ? 's' : ''}`;
  }

  function formatPurchaseDate(item) {
    const rawDate = item?.date || item?.createdAt || item?.updatedAt;
    if (!rawDate) return 'Date unavailable';

    const parsed = new Date(rawDate);
    if (Number.isNaN(parsed.getTime())) return 'Date unavailable';

    return parsed.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  const history = Array.isArray(value?.history)
    ? [...value.history].sort((a, b) => new Date(a?.date || 0) - new Date(b?.date || 0))
    : [];

  const otherPurchases = (Array.isArray(userData) ? userData : [])
    .filter(user => Array.isArray(user?.history))
    .flatMap(user => user.history)
    .filter(item => item?.action?.[0] === "P")
    .sort((a, b) => new Date(b?.date || 0) - new Date(a?.date || 0));

  const purchases = history.filter(item => item?.action?.toLowerCase?.().includes("purchased"));
  const listData = value?.admin ? otherPurchases : purchases;

  function findUserByEmail(email) {
    if (!value?.admin) return `${value?.firstname || ''} ${value?.lastname || ''}`.trim();
    const userObject = (Array.isArray(userData) ? userData : []).find(user => user.username === email);
    if (!userObject) return email || 'Crew Member';
    return `${userObject.firstname || ''} ${userObject.lastname || ''}`.trim();
  }

  function Spinner() {
    if (!isLoading) return null;
    return (
      <expoImage.Image
        alt="spinner"
        source={require('../assets/images/genericspinner.gif')}
        contentFit="contain"
        style={{ marginTop: "-34%", width: '32%', height: '20%', justifyContent: "center", alignItems: "center", zIndex: 20000000, top: "49%" }}
      />
    );
  }

  return (
    <NativeBaseProvider>
      <ImageBackground imageStyle={{ opacity: 0.2 }} source={require('../assets/images/splashbg2.png')} style={styles.backgroundImage}>
        <Box safeAreaTop backgroundColor="#f2f2f2" />
        <HStack bg='amber.300' py="2" px="1" alignItems='center' borderColor="gray.300" borderWidth="1" space={3}>
          <Ionicons
            name="chevron-back-sharp"
            size={24}
            color="black"
            onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Root'))}
          />
          <HStack alignItems='center'>
            <Heading size="lg" color='black'>Purchases</Heading>
          </HStack>
        </HStack>
        <Divider />

        <ScrollView>
          <Center>
            <Box p="2" mt="2" style={styles.border} width="98%">
              <FlatList
                data={listData}
                keyExtractor={(item, idx) => item?._id || item?.date || String(idx)}
                renderItem={({ item }) => (
                  <Box shadow={2} mt="1" mb="1" maxW="100%" rounded="lg" overflow="hidden" borderColor="gray.300" borderWidth="1" _light={{ backgroundColor: "white" }}>
                    <Center>
                      <Stack w="100%" p="2" mx="1" space={2} maxW="100%">
                        <Stack maxW="95%" space={2}>
                          <Center>
                            <Text color="gray.700" fontWeight="600" fontSize={18} textAlign="center" numberOfLines={2}>
                              <Ionicons name="pricetag" size={24} color="#e2c027" /> {` ${findUserByEmail(item?.userEmail)}`}
                            </Text>
                            <Divider color="amber.600" />
                            <Center m={3}>
                              <Image style={{ width: 100, height: 100, borderRadius: 5, resizeMode: 'cover' }} alt="image" source={{ uri: item?.prize?.image }} />
                            </Center>
                            <Divider color="amber.600" />
                            <Text color="gray.700" fontWeight="700" fontSize={16} textAlign="center" numberOfLines={2}>
                              {`${item?.action || 'Purchased'} ${coin(item?.amount || 0)} ${item?.who || ''}`}
                            </Text>
                            <Divider color="amber.600" />
                            <Text color="gray.700" fontWeight="500" fontSize={13} textAlign="center" numberOfLines={2}>Date: {formatPurchaseDate(item)}</Text>
                            <Divider color="amber.600" />
                            <Text color="gray.700" fontWeight="500" fontSize={13} textAlign="center" numberOfLines={3}>Description: {item?.prize?.description || ''}</Text>
                            <Divider color="amber.600" />
                          </Center>
                        </Stack>
                      </Stack>
                    </Center>
                  </Box>
                )}
              />
            </Box>
            {Spinner()}
          </Center>
        </ScrollView>
      </ImageBackground>
    </NativeBaseProvider>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
    width: "100%",
    height: "100%",
  },
  border: {
    borderWidth: 1,
    borderColor: '#e8e5e5',
    borderRadius: 8,
    backgroundColor: '#fff',
  }
});


