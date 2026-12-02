import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';

const partners = [
  {
    id: '1',
    name: 'Kourtney K.',
    topic: 'Web Development',
    status: 'Available',
  },
  {
    id: '2',
    name: 'Tofunmi O.',
    topic: 'JavaScript',
    status: 'Busy',
  },
  {
    id: '3',
    name: 'Jamie R.',
    topic: 'UI/UX',
    status: 'Available',
  },
  {
    id: '4',
    name: 'Maya S.',
    topic: 'Database',
    status: 'Available',
  },
  {
    id: '5',
    name: 'Daniel A.',
    topic: 'Mobile Development',
    status: 'Busy',
  },
  {
    id: '6',
    name: 'Sofia M.',
    topic: 'Design',
    status: 'Available',
  },
];

export default function StudyPartnersScreen() {
  const [search, setSearch] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [requestedPartners, setRequestedPartners] = useState<string[]>([]);

  const filteredPartners = partners.filter((partner) => {
    const matchesSearch =
      partner.name.toLowerCase().includes(search.toLowerCase()) ||
      partner.topic.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      selectedFilter === 'All' ||
      partner.topic.includes(selectedFilter);

    return matchesSearch && matchesFilter;
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Study Partners</Text>

      <TextInput
        style={styles.searchBar}
        placeholder="Search by course or topic"
        value={search}
        onChangeText={setSearch}
      />

      <View style={styles.filters}>
        {['All', 'Web Development', 'Design', 'UI/UX'].map((filter) => (
          <Pressable
            key={filter}
            onPress={() => setSelectedFilter(filter)}
            style={[
              styles.filterButton,
              selectedFilter === filter && styles.activeFilter,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                selectedFilter === filter && styles.activeFilterText,
              ]}
            >
              {filter}
            </Text>
          </Pressable>
        ))}
      </View>

      {filteredPartners.map((partner) => {
        const isRequested = requestedPartners.includes(partner.id);

        return (
          <View key={partner.id} style={styles.partnerCard}>
            <View style={styles.avatar}>
              <Text>👤</Text>
            </View>

            <View style={styles.partnerInfo}>
              <Text style={styles.partnerName}>{partner.name}</Text>
              <Text style={styles.partnerTopic}>{partner.topic}</Text>

              <Text
                style={[
                  styles.status,
                  partner.status === 'Available'
                    ? styles.available
                    : styles.busy,
                ]}
              >
                ● {partner.status}
              </Text>
            </View>

            <Pressable
              style={[
                styles.connectButton,
                isRequested && styles.requestedButton,
              ]}
              onPress={() => {
  if (!isRequested) {
    setRequestedPartners((current) => [
      ...current,
      partner.id,
    ]);

    Alert.alert(
      'Request sent!',
      'We’ll let you know when it’s approved.'
    );
  }
}}
            >
              <Text
                style={[
                  styles.connectButtonText,
                  isRequested && styles.requestedButtonText,
                ]}
              >
                {isRequested ? 'Requested' : 'Connect'}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eef7ff',
    padding: 20,
  },

  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#6cb6f5',
    marginBottom: 18,
    textAlign: 'center',
  },

  searchBar: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },

  filters: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    flexWrap: 'wrap',
  },

  filterButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 16,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },

  activeFilter: {
    backgroundColor: '#6cb6f5',
    borderColor: '#6cb6f5',
  },

  filterText: {
    color: '#4b5563',
  },

  activeFilterText: {
    color: '#ffffff',
  },

  partnerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#dbe5ee',
  },

  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#dceeff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  partnerInfo: {
    flex: 1,
  },

  partnerName: {
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 4,
  },

  partnerTopic: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 5,
  },

  status: {
    fontSize: 13,
    fontWeight: '600',
  },

  available: {
    color: '#4caf7d',
  },

  busy: {
    color: '#f4b942',
  },

  connectButton: {
    borderWidth: 1,
    borderColor: '#6cb6f5',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },

  connectButtonText: {
    color: '#3b82c4',
    fontWeight: '600',
  },

  requestedButton: {
    backgroundColor: '#e5e7eb',
    borderColor: '#e5e7eb',
  },

  requestedButtonText: {
    color: '#6b7280',
  },
});