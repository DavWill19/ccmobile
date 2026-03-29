import { ScrollView, Alert, TouchableOpacity, Platform, TextInput, StyleSheet } from "react-native";
import { NativeBaseProvider, Box, Heading, Text, VStack, HStack, Badge, Button, Divider, Image } from 'native-base';
import { useContext, useMemo, useState, useEffect, useCallback } from "react";
import { UserContext } from "./UserContext";
import * as SecureStore from 'expo-secure-store';
import { apiUrl } from "../utils/apiClient";
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';

export default function EarnScreen() {
  const { value, setValue } = useContext(UserContext);
  const [title, setTitle] = useState("");
  const [coins, setCoins] = useState("");
  const [expiresOn, setExpiresOn] = useState("");
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scope, setScope] = useState('all');
  const [portalUsers, setPortalUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [completingId, setCompletingId] = useState('');

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const nonAdmins = (portalUsers || []).filter((u) => !u?.admin);
    if (!q) return nonAdmins;
    return nonAdmins.filter((u) => `${u?.firstname || ''} ${u?.lastname || ''}`.toLowerCase().includes(q));
  }, [portalUsers, userSearch]);

  const userNameById = useMemo(() => {
    const map = {};
    (portalUsers || []).forEach((u) => {
      const id = String(u?._id || '');
      if (!id) return;
      map[id] = `${u?.firstname || ''} ${u?.lastname || ''}`.trim() || u?.username || 'Crew Member';
    });
    return map;
  }, [portalUsers]);

  const activeTasks = useMemo(() => tasks.filter((t) => t.active), [tasks]);

  const loadUsers = useCallback(async () => {
    if (!value?.admin || !value?.portalId) return;
    try {
      const token = await SecureStore.getItemAsync('token');
      const res = await fetch(apiUrl(`/crewuser/${value.portalId}`), {
        method: 'GET',
        headers: {
          authorization: token ? `bearer ${token}` : 'jwt',
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json();
      if (Array.isArray(data)) setPortalUsers(data);
    } catch (_) {
      // non-blocking
    }
  }, [value?.admin, value?.portalId]);

  const loadTasks = useCallback(async () => {
    if (!value?.portalId) return;
    setLoading(true);
    try {
      const userFilter = value?.admin ? '' : `?userId=${encodeURIComponent(value?._id || '')}`;
      const res = await fetch(apiUrl(`/earn/${value.portalId}${userFilter}`), {
        method: 'GET',
        headers: {
          authorization: 'jwt',
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        setTasks(Array.isArray(data.earn) ? data.earn : []);
      } else {
        throw new Error(data?.message || 'Could not load earning tasks.');
      }
    } catch (err) {
      Alert.alert('Heads up', 'Could not load earning tasks right now.');
    } finally {
      setLoading(false);
    }
  }, [value?.portalId, value?._id, value?.admin]);

  useEffect(() => {
    loadTasks();
    loadUsers();
  }, [loadTasks, loadUsers]);

  useEffect(() => {
    if (!value?.newEarn || !value?._id) return;

    fetch(apiUrl(`/crewuser/alert/${value._id}`), {
      method: 'PUT',
      headers: {
        authorization: 'jwt',
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        newStoreItem: value.newStoreItem,
        newTransaction: value.newTransaction,
        newAnnouncement: value.newAnnouncement,
        newEarn: false,
      }),
    })
      .then((res) => res.json())
      .then((res) => {
        if (res?.success && res?.crewuser) {
          setValue(res.crewuser);
        } else {
          setValue({ ...value, newEarn: false });
        }
      })
      .catch(() => {
        setValue({ ...value, newEarn: false });
      });
  }, [value?.newEarn, value?._id]);

  function selectSingleUser(id) {
    setSelectedUserIds((prev) => (prev[0] === id ? [] : [id]));
  }

  function formatDateYYYYMMDD(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getSafeExpirePickerDate() {
    if (!expiresOn) return new Date();

    const parsed = new Date(`${expiresOn}T12:00:00`);
    if (Number.isNaN(parsed.getTime())) return new Date();

    return parsed;
  }

  function onChangeExpireDate(event, selectedDate) {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
      if (event?.type === 'dismissed') return;
    }
    if (!selectedDate) return;
    setExpiresOn(formatDateYYYYMMDD(selectedDate));
  }

  const triggerPushNotificationHandler = (tokenOrTokens, title, body) => {
    const tokens = Array.isArray(tokenOrTokens) ? tokenOrTokens : [tokenOrTokens];
    const validTokens = tokens.filter((t) => typeof t === 'string' && t.length > 0);
    if (!validTokens.length) return;

    validTokens.forEach((pushToken) => {
      fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Accept-Encoding": "gzip,deflate",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: pushToken,
          title,
          body,
        }),
      }).catch(() => {});
    });
  };

  async function addTask() {
    const num = Number(coins);
    if (!title.trim() || !Number.isFinite(num) || num <= 0) {
      Alert.alert('Invalid task', 'Please add a title and coin amount greater than 0.');
      return;
    }

    if (scope === 'selected' && selectedUserIds.length !== 1) {
      Alert.alert('Select one user', 'Choose exactly one crew member for this challenge.');
      return;
    }

    if (expiresOn.trim()) {
      const validDate = /^\d{4}-\d{2}-\d{2}$/.test(expiresOn.trim()) && !Number.isNaN(new Date(expiresOn.trim()).getTime());
      if (!validDate) {
        Alert.alert('Invalid date', 'Use YYYY-MM-DD for expiration date.');
        return;
      }
    }

    try {
      setSaving(true);
      const token = await SecureStore.getItemAsync('token');
      const res = await fetch(apiUrl(`/earn/${value.portalId}`), {
        method: 'POST',
        headers: {
          authorization: token ? `bearer ${token}` : 'jwt',
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: title.trim(),
          coins: num,
          createdBy: value?.username || value?.firstname || 'admin',
          scope,
          assignedUserIds: scope === 'selected' ? selectedUserIds : [],
          expiresAt: expiresOn.trim() ? `${expiresOn.trim()}T23:59:59.999Z` : null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Failed to add task.');
      }

      const nonAdminUsers = (Array.isArray(portalUsers) ? portalUsers : []).filter((u) => !u?.admin);
      const recipientTokens = scope === 'selected'
        ? nonAdminUsers
            .filter((u) => selectedUserIds.includes(String(u?._id || '')))
            .map((u) => u?.pushToken)
        : nonAdminUsers.map((u) => u?.pushToken);

      const audienceLabel = scope === 'selected' ? 'A new challenge was assigned to you.' : 'A new challenge is available in Earn.';
      triggerPushNotificationHandler(
        recipientTokens,
        `New Way to Earn: ${title.trim()}`,
        `${audienceLabel} Reward: +${num} Crew Coin${num === 1 ? '' : 's'}.`
      );

      setTitle('');
      setCoins('');
      setScope('all');
      setSelectedUserIds([]);
      setUserSearch('');
      setExpiresOn('');
      await loadTasks();
    } catch (err) {
      Alert.alert('Heads up', 'Could not add task right now.');
    } finally {
      setSaving(false);
    }
  }

  async function archiveTask(id) {
    try {
      const token = await SecureStore.getItemAsync('token');
      const res = await fetch(apiUrl(`/earn/item/${id}`), {
        method: 'PUT',
        headers: {
          authorization: token ? `bearer ${token}` : 'jwt',
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ active: false }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Failed to end challenge.');
      }

      setTasks((prev) => prev.map((t) => (t._id === id ? { ...t, active: false } : t)));
    } catch (err) {
      Alert.alert('Heads up', 'Could not end challenge right now.');
    }
  }

  function resetChallengeCompletion(task) {
    const taskId = task?._id || task?.id;
    if (!taskId) return;

    Alert.alert(
      'Reset completion?',
      'Mark this challenge as not completed again? This allows crew to notify completion again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await SecureStore.getItemAsync('token');
              const res = await fetch(apiUrl(`/earn/item/${taskId}`), {
                method: 'PUT',
                headers: {
                  authorization: token ? `bearer ${token}` : 'jwt',
                  Accept: 'application/json',
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ completedBy: [] }),
              });
              const data = await res.json();
              if (!res.ok || !data?.success) {
                throw new Error(data?.message || 'Could not reset completion.');
              }

              setTasks((prev) => prev.map((t) => {
                const id = t?._id || t?.id;
                if (String(id) !== String(taskId)) return t;
                return data?.earn ? data.earn : { ...t, completedBy: [] };
              }));

              Alert.alert('Updated', 'Challenge completion was reset.');
            } catch (_) {
              Alert.alert('Heads up', 'Could not reset completion right now.');
            }
          },
        },
      ]
    );
  }

  function confirmChallengeComplete(task) {
    const taskId = task?._id || task?.id;
    if (!taskId) return;

    Alert.alert(
      'Confirm completion',
      'Are you sure you want to notify your admin that this task is completed? An email will be sent to your admin!',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, notify admin',
          onPress: async () => {
            try {
              setCompletingId(String(taskId));
              const token = await SecureStore.getItemAsync('token');
              const res = await fetch(apiUrl(`/earn/item/${taskId}/complete`), {
                method: 'POST',
                headers: {
                  authorization: token ? `bearer ${token}` : 'jwt',
                  Accept: 'application/json',
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  userId: String(value?._id || ''),
                  userName: value?.username || `${value?.firstname || ''} ${value?.lastname || ''}`.trim(),
                  firstname: value?.firstname || '',
                  lastname: value?.lastname || '',
                }),
              });
              const data = await res.json();
              if (!res.ok || !data?.success) {
                throw new Error(data?.message || 'Could not mark challenge complete.');
              }

              setTasks((prev) => prev.map((t) => {
                const id = t?._id || t?.id;
                if (String(id) !== String(taskId)) return t;
                return data?.earn ? data.earn : t;
              }));

              if (data?.alreadyCompleted) {
                Alert.alert('Already sent', 'You already notified your admin for this task.');
              } else {
                Alert.alert('Nice!', 'Task completion was sent to your admin.');
              }
            } catch (err) {
              Alert.alert('Heads up', 'Could not mark challenge complete right now.');
            } finally {
              setCompletingId('');
            }
          },
        },
      ]
    );
  }

  return (
    <NativeBaseProvider>
      <AppBar value={value} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <Box p="4">
          <Heading size="lg">How to Earn</Heading>

          {value?.admin ? (
            <Box mt="4" p="3" borderWidth="1" borderColor="gray.300" borderRadius="12" bg="white">
              <Heading size="sm" mb="3">Admin: Add Earning Task</Heading>
              <VStack space={2}>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Task title (example: Clean close checklist 5 days)"
                  placeholderTextColor="#9ca3af"
                  style={styles.input}
                />
                <TextInput
                  value={coins}
                  onChangeText={(text) => setCoins(text.replace(/[^0-9]/g, ''))}
                  placeholder="Coin reward"
                  placeholderTextColor="#9ca3af"
                  keyboardType="numeric"
                  style={styles.input}
                />
                <HStack space={2} alignItems="center">
                  <Button
                    flex={1}
                    variant="outline"
                    borderColor="gray.300"
                    onPress={() => setShowDatePicker(true)}
                  >
                    {expiresOn ? `Expires: ${expiresOn}` : 'Set Expiration Date'}
                  </Button>
                  {expiresOn ? (
                    <Button variant="ghost" colorScheme="coolGray" onPress={() => setExpiresOn('')}>Clear</Button>
                  ) : null}
                </HStack>
                {showDatePicker ? (
                  <>
                    <DateTimePicker
                      value={getSafeExpirePickerDate()}
                      mode="date"
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                      themeVariant={Platform.OS === 'ios' ? 'light' : undefined}
                      textColor={Platform.OS === 'ios' ? '#111827' : undefined}
                      style={Platform.OS === 'ios' ? { height: 160 } : undefined}
                      onChange={onChangeExpireDate}
                    />
                    {Platform.OS === 'ios' ? (
                      <Button size="sm" variant="ghost" onPress={() => setShowDatePicker(false)}>Done</Button>
                    ) : null}
                  </>
                ) : null}

                <HStack space={2}>
                  <Button
                    flex={1}
                    variant={scope === 'all' ? 'solid' : 'outline'}
                    bg={scope === 'all' ? 'amber.500' : undefined}
                    onPress={() => setScope('all')}
                  >
                    Open to All
                  </Button>
                  <Button
                    flex={1}
                    variant={scope === 'selected' ? 'solid' : 'outline'}
                    bg={scope === 'selected' ? 'amber.500' : undefined}
                    onPress={() => setScope('selected')}
                  >
                    One User
                  </Button>
                </HStack>

                {scope === 'selected' ? (
                  <Box mt="1" p="2" borderWidth="1" borderColor="gray.200" borderRadius="10">
                    <TextInput
                      value={userSearch}
                      onChangeText={setUserSearch}
                      placeholder="Search crew by name"
                      placeholderTextColor="#9ca3af"
                      style={styles.input}
                    />
                    <VStack space={1}>
                      {filteredUsers.map((u) => {
                        const id = String(u?._id || '');
                        const selected = selectedUserIds.includes(id);
                        const fullName = `${u?.firstname || ''} ${u?.lastname || ''}`.trim() || u?.username;
                        return (
                          <TouchableOpacity key={id} onPress={() => selectSingleUser(id)}>
                            <HStack justifyContent="space-between" alignItems="center" p="2" borderWidth="1" borderColor={selected ? 'amber.400' : 'gray.200'} borderRadius="8" bg={selected ? 'amber.50' : 'white'}>
                              <Text>{fullName}</Text>
                              <Badge colorScheme={selected ? 'amber' : 'coolGray'}>{selected ? 'Selected' : 'Tap to add'}</Badge>
                            </HStack>
                          </TouchableOpacity>
                        );
                      })}
                      {filteredUsers.length === 0 ? <Text color="gray.500" fontSize="xs">No crew users found.</Text> : null}
                    </VStack>
                  </Box>
                ) : null}

                <Button bg="emerald.600" _pressed={{ bg: 'emerald.700' }} onPress={addTask} isLoading={saving} isDisabled={saving}>Add Task</Button>
              </VStack>
            </Box>
          ) : null}

          <Box mt="4">
            <HStack justifyContent="space-between" alignItems="center" mb="2" flexWrap="nowrap">
              <Heading size="sm" flex={1} noOfLines={1}>Active Ways to Earn</Heading>
              <Badge colorScheme="amber" rounded="md" ml="2" flexShrink={0}>{activeTasks.length} active</Badge>
            </HStack>

            <VStack space={2}>
              {activeTasks.map((task) => {
                const taskAssignedId = String(task?.assignedUserIds?.[0] || '');
                const isPersonalChallenge = task.scope === 'selected' && taskAssignedId && taskAssignedId === String(value?._id || '');
                const currentUserId = String(value?._id || '');
                const isCompletedByCurrentUser = Array.isArray(task?.completedBy)
                  && task.completedBy.some((entry) => String(entry?.userId || '') === currentUserId);
                const taskId = String(task?._id || task?.id || '');

                return (
                <Box key={task._id || task.id} p="3" borderWidth="1" borderColor="gray.200" borderRadius="10" bg="white">
                  <HStack justifyContent="space-between" alignItems="center" flexWrap="nowrap">
                    <Text fontWeight="700" flex={1} noOfLines={1} pr="2">{task.title}</Text>
                    <Badge colorScheme="cyan" rounded="md" ml="2" flexShrink={0}>+{task.coins} coins</Badge>
                  </HStack>
                  <VStack mt="1" space={1}>
                    {isPersonalChallenge ? (
                      <Badge alignSelf="flex-start" colorScheme="amber" rounded="md">
                        <Text bold color="amber.800">Personal Challenge</Text>
                      </Badge>
                    ) : (
                      <Text color="gray.600" fontSize="xs">
                        {task.scope === 'selected'
                          ? `Assigned to: ${userNameById[taskAssignedId] || 'Selected user'}`
                          : 'Open challenge'}
                      </Text>
                    )}
                    {task?.expiresAt ? (() => {
                      const expiresDate = new Date(task.expiresAt);
                      const isExpired = !Number.isNaN(expiresDate.getTime()) && expiresDate.getTime() < Date.now();

                      return (
                        <Text color={isExpired ? 'red.600' : 'gray.500'} fontSize="xs" fontWeight={isExpired ? '700' : '400'}>
                          {isExpired ? 'Expired' : 'Expires'}: {expiresDate.toLocaleDateString()}
                        </Text>
                      );
                    })() : null}
                  </VStack>

                  {value?.admin ? (
                    <VStack mt="3" space={2}>
                      {Array.isArray(task?.completedBy) && task.completedBy.length > 0 ? (
                        <Text color="emerald.700" fontSize="xs" fontWeight="600">
                          {task.completedBy.length} completion {task.completedBy.length === 1 ? 'notification' : 'notifications'} received
                        </Text>
                      ) : null}
                      <HStack space={2}>
                        <Button
                          size="xs"
                          variant="outline"
                          colorScheme="coolGray"
                          onPress={() => archiveTask(task._id || task.id)}
                        >
                          End Challenge
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          colorScheme="danger"
                          onPress={() => resetChallengeCompletion(task)}
                          isDisabled={!Array.isArray(task?.completedBy) || task.completedBy.length === 0}
                        >
                          Mark Not Complete
                        </Button>
                      </HStack>
                    </VStack>
                  ) : (
                    <Button
                      mt="3"
                      size="sm"
                      variant={isCompletedByCurrentUser ? 'solid' : 'outline'}
                      colorScheme={isCompletedByCurrentUser ? 'emerald' : 'coolGray'}
                      onPress={() => confirmChallengeComplete(task)}
                      isLoading={completingId === taskId}
                    >
                      <HStack alignItems="center" space={1.5}>
                        <Ionicons name="checkmark-circle" size={16} color={isCompletedByCurrentUser ? 'white' : '#6b7280'} />
                        <Text color={isCompletedByCurrentUser ? 'white' : 'gray.600'} fontWeight="600">Notify Task Completed</Text>
                      </HStack>
                    </Button>
                  )}
                </Box>
                );
              })}

              {!loading && activeTasks.length === 0 ? (
                <Text color="gray.500">No active tasks yet. Ask your admin to add one.</Text>
              ) : null}
            </VStack>
          </Box>

          <Divider my="4" />
          <Button variant="ghost" onPress={loadTasks} isDisabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
        </Box>
      </ScrollView>
    </NativeBaseProvider>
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
    { icon: 'megaphone-outline', unlocked: false },
    { icon: 'cube-outline', unlocked: false },
    { icon: 'trophy-outline', unlocked: false },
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

function AppBar({ value }) {
  const latestBadgeIcon = getLatestHeaderBadgeIcon(value);

  return (
    <>
      <Box safeAreaTop backgroundColor="#ffffff" />
      <HStack bg='#ffffff' px="5" py="2" justifyContent='space-between' alignItems='center' borderBottomWidth={1} borderColor="coolGray.200">
        <HStack space="4" alignItems='center'>
          <Image alt="logo" style={{ width: 200, resizeMode: 'contain', height: 50, marginLeft: -21 }} source={require('../assets/images/crewcoinlogo.png')} />
        </HStack>
        <HStack space="1" alignItems="center">
          {latestBadgeIcon ? (
            <Badge colorScheme="amber" rounded="full" px="2" py="0.5">
              <Ionicons name={latestBadgeIcon} size={16} color="#0284c7" />
            </Badge>
          ) : null}
          <Text px="1" style={{ color: '#111827', fontSize: 15, fontWeight: '600', letterSpacing: 0.2 }}>
            {`${value?.firstname || ''} ${value?.lastname || ''}`.trim()}
          </Text>
        </HStack>
      </HStack>
    </>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    marginBottom: 8,
    color: '#111827',
  },
});
