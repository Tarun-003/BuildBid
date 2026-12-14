ALTER TABLE public.bids ADD COLUMN client_ref text, ADD COLUMN client_name text;

UPDATE public.bids b SET client_ref = c.client_id, client_name = c.name FROM public.clients c WHERE c.id = b.client_id;

CREATE OR REPLACE FUNCTION public.resolve_auto_bids(p_auction_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_auction public.auctions%rowtype;
  v_lead public.bids%rowtype;
  v_auto record;
  v_next numeric;
BEGIN
  SELECT * INTO v_auction FROM public.auctions WHERE id = p_auction_id;
  IF v_auction.mode <> 'live' THEN RETURN; END IF;
  FOR i IN 1..500 LOOP
    SELECT * INTO v_lead FROM public.bids WHERE auction_id = p_auction_id ORDER BY amount DESC, placed_at ASC LIMIT 1;
    v_next := coalesce(v_lead.amount, v_auction.base_price - v_auction.increment) + v_auction.increment;
    SELECT ab.*, c.client_id AS client_ref, c.name AS client_name INTO v_auto FROM public.auto_bids ab
      JOIN public.clients c ON c.id = ab.client_id
      WHERE ab.auction_id = p_auction_id
        AND (v_lead.client_id IS NULL OR ab.client_id <> v_lead.client_id)
        AND ab.max_amount >= v_next AND c.emd_verified AND c.is_activated
      ORDER BY ab.max_amount DESC, ab.updated_at ASC LIMIT 1;
    IF NOT FOUND THEN EXIT; END IF;
    INSERT INTO public.bids (auction_id, client_id, client_ref, client_name, amount, is_auto) VALUES (p_auction_id, v_auto.client_id, v_auto.client_ref, v_auto.client_name, v_next, true);
    IF v_auction.ends_at - now() <= interval '2 minutes' THEN
      UPDATE public.auctions SET ends_at = ends_at + interval '3 minutes', extensions = extensions + 1 WHERE id = p_auction_id RETURNING * INTO v_auction;
    END IF;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.place_bid(p_auction_id uuid, p_amount numeric)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_client public.clients%rowtype;
  v_auction public.auctions%rowtype;
  v_lead public.bids%rowtype;
  v_next numeric;
  v_bid public.bids%rowtype;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'Enter a valid bid amount.'; END IF;
  SELECT * INTO v_client FROM public.clients WHERE user_id = (SELECT auth.uid()) AND is_activated;
  IF NOT FOUND THEN RAISE EXCEPTION 'Client account not found.'; END IF;
  IF NOT v_client.emd_verified OR coalesce(v_client.permissions->>'bid', 'true') = 'false' THEN RAISE EXCEPTION 'Your EMD is not verified for bidding.'; END IF;
  SELECT * INTO v_auction FROM public.auctions WHERE id = p_auction_id FOR UPDATE;
  IF NOT FOUND OR v_auction.status <> 'Live' OR v_auction.ends_at <= now() THEN RAISE EXCEPTION 'This auction is not accepting bids.'; END IF;
  IF v_auction.mode = 'sealed' THEN
    IF p_amount < v_auction.base_price THEN RAISE EXCEPTION 'Tender must be at least the starting price.'; END IF;
    DELETE FROM public.bids WHERE auction_id = p_auction_id AND client_id = v_client.id;
    INSERT INTO public.bids (auction_id, client_id, client_ref, client_name, amount) VALUES (p_auction_id, v_client.id, v_client.client_id, v_client.name, p_amount) RETURNING * INTO v_bid;
  ELSE
    SELECT * INTO v_lead FROM public.bids WHERE auction_id = p_auction_id ORDER BY amount DESC, placed_at ASC LIMIT 1;
    IF v_lead.client_id = v_client.id THEN RAISE EXCEPTION 'You are already the highest bidder.'; END IF;
    v_next := coalesce(v_lead.amount, v_auction.base_price - v_auction.increment) + v_auction.increment;
    IF p_amount < v_next THEN RAISE EXCEPTION 'Bid must be at least %.', v_next; END IF;
    INSERT INTO public.bids (auction_id, client_id, client_ref, client_name, amount) VALUES (p_auction_id, v_client.id, v_client.client_id, v_client.name, p_amount) RETURNING * INTO v_bid;
  END IF;
  IF v_auction.ends_at - now() <= interval '2 minutes' THEN
    UPDATE public.auctions SET ends_at = ends_at + interval '3 minutes', extensions = extensions + 1 WHERE id = p_auction_id RETURNING * INTO v_auction;
  END IF;
  PERFORM public.resolve_auto_bids(p_auction_id);
  INSERT INTO public.audit_logs (builder_id, actor_user_id, actor_client_id, action, entity_type, entity_id, details)
    VALUES (v_auction.builder_id, auth.uid(), v_client.id, 'bid.placed', 'auction', p_auction_id::text, jsonb_build_object('amount', p_amount));
  SELECT * INTO v_lead FROM public.bids WHERE auction_id = p_auction_id ORDER BY amount DESC, placed_at ASC LIMIT 1;
  SELECT * INTO v_auction FROM public.auctions WHERE id = p_auction_id;
  RETURN jsonb_build_object('bidId', v_bid.id, 'highestClientId', v_lead.client_id, 'highestClientRef', v_lead.client_ref, 'highestAmount', v_lead.amount, 'endsAt', v_auction.ends_at, 'extensions', v_auction.extensions);
END;
$$;