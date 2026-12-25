#!/bin/bash
n=$1;t=$2;shift 2; w=$(mktemp -d ./w.XXXX)
i=0;for p in "1704067200 1735603200" "1735603200 1767139200" "1767139200 1795800000";do i=$((i+1)); env "$@" ./fibo $t $p > $w/$i;done
(cat $w/1;tail -qn +2 $w/2 $w/3)>v_$n.csv; rm $w/1 $w/2 $w/3; rmdir $w
