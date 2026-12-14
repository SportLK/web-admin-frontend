'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { venuesApi } from '../services/api';
import { CreateVenueDto, Venue } from '../types';
import { VenueModal } from './components/VenueModal';
import { DeleteModal } from './components/DeleteModal';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';

export default function VenuesPage() {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSport, setSelectedSport] = useState<string>('ALL');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);
  const [deletingVenue, setDeletingVenue] = useState<Venue | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const fetchVenues = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await venuesApi.getAll();
      setVenues(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message || 'Unable to connect to the SportLK backend.');
      setVenues([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVenues();
  }, [fetchVenues]);

  const handleCreateVenue = async (dto: CreateVenueDto) => {
    try {
      await venuesApi.create(dto);
      showToast(`"${dto.venueName}" added to venue directory`);
      await fetchVenues();
    } catch (err: any) {
      showToast(err.message || 'Could not create venue');
    }
  };

  const handleUpdateVenue = async (dto: CreateVenueDto) => {
    if (!editingVenue) return;
    try {
      await venuesApi.update(editingVenue.id, dto);
      showToast(`"${dto.venueName}" updated`);
      await fetchVenues();
    } catch (err: any) {
      showToast(err.message || 'Could not update venue');
    }
  };

  const handleToggleStatus = async (venue: Venue) => {
    const currentIsActive =
      typeof venue.isActive === 'number' ? venue.isActive === 1 : !!venue.isActive;
    try {
      await venuesApi.toggleStatus(venue.id, !currentIsActive);
      showToast(`${venue.venueName} marked ${!currentIsActive ? 'Active' : 'Inactive'}`);
      await fetchVenues();
    } catch {
      showToast('Failed to change venue status');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingVenue) return;
    try {
      await venuesApi.delete(deletingVenue.id);
      showToast(`"${deletingVenue.venueName}" removed`);
      await fetchVenues();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete venue');
    }
  };

  const filteredVenues = venues.filter((v) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      v.venueName.toLowerCase().includes(q) ||
      v.city.toLowerCase().includes(q) ||
      v.addressLine.toLowerCase().includes(q);
    const matchesSport =
      selectedSport === 'ALL' ||
      v.facilities?.some((f) => String(f.sportType).toUpperCase() === selectedSport);
    return matchesSearch && matchesSport;
  });

  const formatSportsList = (v: Venue) => {
    const list = (v.facilities || []).map((f) => {
      const s = String(f.sportType);
      return s.charAt(0) + s.slice(1).toLowerCase();
    });
    return list.length > 0 ? list.join(', ') : 'Multi-sport';
  };

  return (
    <>
      <AdminShell breadcrumbs={[{ label: 'Venues' }]}>
        {toastMsg && (
          <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#111A2B] px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
            {toastMsg}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">Venue directory</h1>
            <p className="text-sm text-[#64748B] mt-1">
              Maintain venues for discovery and tournament selection.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#111A2B] hover:bg-[#1E293B] px-4 py-2.5 text-xs font-semibold text-white transition-colors self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            Add venue
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-center justify-between">
            <span>{error}</span>
            <button type="button" onClick={fetchVenues} className="font-semibold underline">
              Retry
            </button>
          </div>
        )}

        {/* Search & Sport Filter Row */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search venues..."
            className="w-full sm:w-72 rounded-lg border border-[#E2E6EC] bg-white px-3.5 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#111A2B]"
          />
          <select
            value={selectedSport}
            onChange={(e) => setSelectedSport(e.target.value)}
            className="w-full sm:w-48 rounded-lg border border-[#E2E6EC] bg-white px-3 py-2 text-xs font-medium text-[#0F172A]"
          >
            <option value="ALL">All sports</option>
            <option value="CRICKET">Cricket</option>
            <option value="FOOTBALL">Football</option>
            <option value="FUTSAL">Futsal</option>
            <option value="BADMINTON">Badminton</option>
            <option value="BASKETBALL">Basketball</option>
            <option value="VOLLEYBALL">Volleyball</option>
          </select>
        </div>

        {/* Table Card */}
        <div className="rounded-xl border border-[#EAEDF1] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#EAEDF1] text-[10.5px] font-semibold uppercase tracking-wider text-[#8A94A6]">
                  <th className="px-6 py-3.5">VENUE</th>
                  <th className="px-6 py-3.5">SPORT</th>
                  <th className="px-6 py-3.5">ADDRESS</th>
                  <th className="px-6 py-3.5">MAP LOCATION</th>
                  <th className="px-6 py-3.5">RATE / HOUR</th>
                  <th className="px-6 py-3.5">STATUS</th>
                  <th className="px-6 py-3.5 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F5] text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-[#64748B]">
                      Loading venues…
                    </td>
                  </tr>
                ) : filteredVenues.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-[#64748B]">
                      No venues found. Click &ldquo;+ Add venue&rdquo; to register a ground with its map location.
                    </td>
                  </tr>
                ) : (
                  filteredVenues.map((v) => {
                    const isActive =
                      typeof v.isActive === 'number' ? v.isActive === 1 : !!v.isActive;
                    return (
                      <tr key={v.id} className="hover:bg-[#FAFBFD] transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-[#0F172A]">{v.venueName}</p>
                        </td>
                        <td className="px-6 py-4 text-[#334155]">{formatSportsList(v)}</td>
                        <td className="px-6 py-4 text-[#334155]">
                          {v.addressLine}, {v.city}
                        </td>
                        <td className="px-6 py-4">
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${v.latitude},${v.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#4D7C0F] hover:underline"
                          >
                            <span>View Map</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                        <td className="px-6 py-4 text-[#334155]">
                          LKR {Number(v.hourlyBaseRate || 0).toLocaleString()}
                        </td>
                        <td className="px-6 py-4">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(v)}
                            className={`font-semibold ${
                              isActive ? 'text-[#4D7C0F]' : 'text-[#94A3B8]'
                            }`}
                          >
                            {isActive ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingVenue(v)}
                              className="rounded-lg border border-[#E2E6EC] bg-white hover:bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingVenue(v)}
                              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Remove venue"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </AdminShell>

      <VenueModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleCreateVenue}
      />

      <VenueModal
        isOpen={!!editingVenue}
        onClose={() => setEditingVenue(null)}
        onSave={handleUpdateVenue}
        initialData={editingVenue}
      />

      <DeleteModal
        venue={deletingVenue}
        onClose={() => setDeletingVenue(null)}
        onConfirm={handleDeleteConfirm}
      />
    </>
  );
}
