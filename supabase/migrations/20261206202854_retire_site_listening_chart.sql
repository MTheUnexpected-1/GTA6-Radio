revoke execute on function public.radio_record_listen(text) from authenticated;
revoke execute on function radio_private.record_listen(text) from authenticated;
revoke execute on function public.radio_worldwide_chart() from anon, authenticated;
revoke execute on function radio_private.worldwide_chart() from anon, authenticated;
