create index if not exists itinerary_items_trip_accommodation_idx
    on public.itinerary_items (trip_id, accommodation_id);;
